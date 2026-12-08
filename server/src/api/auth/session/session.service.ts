import { Prisma, Session } from '@generated/prisma/client';
import { PrismaService } from '@infra/prisma/prisma.service';
import { RedisService } from '@infra/redis/redis.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { REDIS_KEYS } from '@libs/constants/redis-keys.constants';
import { SUCCESS_MESSAGES } from '@libs/constants/success-messages.constants';
import { MessageResponse } from '@libs/types/messages/message-detail.types';
import { extractClientIP } from '@libs/utils/extract-client-ip.util';
import { isPrivateIP } from '@libs/utils/is-private.ip.util';
import { normalizeIp } from '@libs/utils/normalize-ip.util';
import { splitToken } from '@libs/utils/refresh-token.util';
import { hashToken } from '@libs/utils/token.util';
import { HttpService } from '@nestjs/axios';
import {
	ForbiddenException,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { plainToInstance } from 'class-transformer';
import { UAParser } from 'ua-parser-js';
import { CreateSessionDto } from './dto/create-session.dto';
import { IpApiDto } from './dto/ip-api.dto';
import { RotateSessionDto } from './dto/rotate-session.dto';
import { SessionDto } from './dto/session.dto';
import { UserAgentDto } from './dto/user-agent.dto';

@Injectable()
export class SessionService {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly httpService: HttpService,
		private readonly redisService: RedisService,
	) {}

	public async createSession(
		dto: CreateSessionDto,
		tx?: Prisma.TransactionClient,
	): Promise<Session> {
		const { hashToken, expiresAt, clientInfo, userId } = dto;

		const prisma = tx ?? this.prismaService;

		const ipData =
			clientInfo?.ip && !isPrivateIP(clientInfo.ip)
				? await this.getInfoFromIp(clientInfo.ip)
				: null;
		const userAgentData = clientInfo?.userAgent
			? this.getInfoFromUserAgent(clientInfo.userAgent)
			: null;

		const session = await prisma.session.create({
			data: {
				hashToken,
				expiresAt,
				ipAddress: clientInfo?.ip ?? null,
				userAgent: clientInfo?.userAgent,
				...(ipData && {
					city: ipData.city,
					countryCode: ipData.countryCode,
					region: ipData.regionName,
				}),
				...(userAgentData && {
					osName: userAgentData.osName,
					deviceType: userAgentData.deviceType,
					browserName: userAgentData.browserName,
					browserVersion: userAgentData.browserVersion,
				}),
				user: { connect: { id: userId } },
			},
		});

		return session;
	}

	public async rotateSession(
		sessionId: string,
		dto: RotateSessionDto,
		tx?: Prisma.TransactionClient,
	): Promise<Session> {
		const { clientInfo, expiresAt, hashToken, previousToken, userId } = dto;
		const { ip, userAgent } = clientInfo;

		const prisma = tx ?? this.prismaService;

		const geo: IpApiDto | null = isPrivateIP(ip)
			? null
			: await this.getInfoFromIp(ip);

		const parsedUa = this.getInfoFromUserAgent(userAgent);

		return await prisma.session.update({
			where: { id: sessionId, userId },
			data: {
				hashToken,
				previousToken,
				ipAddress: ip ?? null,
				countryCode: geo?.countryCode,
				city: geo?.city,
				userAgent,
				expiresAt,
				rotatedAt: new Date(),
				...parsedUa,
			},
		});
	}

	public async getUserSessions(
		userId: string,
		refreshToken: string,
	): Promise<SessionDto[]> {
		const allSessions = await this.prismaService.session.findMany({
			where: { userId },
			orderBy: { createdAt: 'desc' },
		});

		const { sessionId, rawToken } = splitToken(refreshToken);

		const currentSession = await this.getSessionByRefreshToken(
			userId,
			sessionId,
			rawToken,
		);

		const mappedSessions = allSessions.map(
			({ hashToken: _rt, previousToken: _pt, userAgent: _ua, ...rest }) => ({
				...rest,
				isCurrent: rest.id === currentSession.id,
			}),
		);

		return plainToInstance(SessionDto, mappedSessions);
	}

	public async findSessionById(sessionId: string): Promise<Session> {
		const session = await this.prismaService.session.findUnique({
			where: { id: sessionId },
		});

		if (!session) throw new NotFoundException(ERROR_MESSAGES.SESSION.NOT_FOUND);

		return session;
	}

	public async findSessionByIdAndToken(
		sessionId: string,
		token: string,
	): Promise<Session> {
		const session = await this.prismaService.session.findFirst({
			where: {
				id: sessionId,
				hashToken: token,
			},
		});

		if (!session) throw new NotFoundException(ERROR_MESSAGES.SESSION.NOT_FOUND);

		if (session.expiresAt < new Date())
			throw new UnauthorizedException(ERROR_MESSAGES.SESSION.EXPIRED);

		return session;
	}

	public async deleteSession(
		userId: string,
		sessionId: string,
	): Promise<MessageResponse> {
		const session = await this.findSessionById(sessionId);

		if (session.userId !== userId)
			throw new ForbiddenException(ERROR_MESSAGES.SESSION.DELETE_FORBIDDEN);

		await this.prismaService.session.delete({
			where: { id: sessionId },
		});

		await this.redisService.set(
			REDIS_KEYS.SESSION_BLACKLIST(session.id),
			'1',
			15 * 60,
		);

		return SUCCESS_MESSAGES.SESSION.SESSION_DELETED;
	}

	public async deleteAllOtherSessions(
		userId: string,
		refreshToken: string,
		tx?: Prisma.TransactionClient,
	): Promise<MessageResponse> {
		const prisma = tx ?? this.prismaService;

		const { sessionId, rawToken } = splitToken(refreshToken);

		const currentSession = await this.getSessionByRefreshToken(
			userId,
			sessionId,
			rawToken,
			prisma,
		);

		const otherSessions = await prisma.session.findMany({
			where: {
				userId,
				id: { not: currentSession.id },
			},
			select: { id: true },
		});

		if (otherSessions.length === 0)
			return SUCCESS_MESSAGES.SESSION.OTHER_SESSIONS_DELETED;

		await prisma.session.deleteMany({
			where: {
				id: { in: otherSessions.map((s) => s.id) },
			},
		});

		const blacklistEntries = otherSessions.reduce<Record<string, string>>(
			(acc, session) => {
				acc[REDIS_KEYS.SESSION_BLACKLIST(session.id)] = '1';
				return acc;
			},
			{},
		);

		await this.redisService.setBatch(blacklistEntries, 20 * 60);

		return SUCCESS_MESSAGES.SESSION.OTHER_SESSIONS_DELETED;
	}

	@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
	private async handleTerminateExpiredSessions(): Promise<void> {
		const now = new Date();

		await this.prismaService.session.deleteMany({
			where: { expiresAt: { lt: now } },
		});
	}

	private async getInfoFromIp(ip: string): Promise<IpApiDto | null> {
		const normalizedIp = normalizeIp(ip);
		const clientIp = extractClientIP(normalizedIp);

		try {
			const response = await this.httpService.axiosRef.get<IpApiDto>(
				`http://ip-api.com/json/${clientIp}?fields=countryCode,region,regionName,city,query`,
			);

			return response.data;
		} catch (error) {
			console.log(error);
			return null;
		}
	}

	private async getSessionByRefreshToken(
		userId: string,
		sessionId: string,
		rawRefreshToken: string,
		tx?: Prisma.TransactionClient,
	): Promise<SessionDto> {
		const prisma = tx ?? this.prismaService;

		const refreshTokenHash = hashToken(rawRefreshToken);

		const rotateGap = new Date(Date.now() - 2 * 60 * 1000);

		const session = await prisma.session.findFirst({
			where: {
				id: sessionId,
				userId,
				OR: [
					{ hashToken: refreshTokenHash },
					{ previousToken: refreshTokenHash, rotatedAt: { gt: rotateGap } },
				],
			},
		});

		if (!session) throw new NotFoundException(ERROR_MESSAGES.SESSION.NOT_FOUND);

		const {
			hashToken: _rt,
			previousToken: _pt,
			userAgent: _ua,
			...rest
		} = session;

		return { ...rest, isCurrent: true };
	}

	private getInfoFromUserAgent(userAgent: string): UserAgentDto {
		const parser = new UAParser(userAgent);
		const result = parser.getResult();

		const deviceType = result.device.type || 'desktop';
		const browserName = result.browser.name;
		const browserVersion = result.browser.version;
		const osName = result.os.name;

		return { deviceType, browserName, browserVersion, osName };
	}
}
