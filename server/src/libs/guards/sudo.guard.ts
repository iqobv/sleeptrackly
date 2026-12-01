import { PrismaService } from '@infra/prisma/prisma.service';
import { RedisService } from '@infra/redis/redis.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { REDIS_KEYS } from '@libs/constants/redis-keys.constants';
import { hashToken } from '@libs/utils/token.util';
import {
	CanActivate,
	ExecutionContext,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class SudoGuard implements CanActivate {
	constructor(
		private readonly prismaService: PrismaService,
		private readonly redisService: RedisService,
	) {}

	public async canActivate(context: ExecutionContext): Promise<boolean> {
		const req = context.switchToHttp().getRequest<Request>();
		const userId = (req.user as { id?: string } | undefined)?.id;

		if (!userId)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.UNAUTHORIZED);

		const user = await this.prismaService.user.findUnique({
			where: { id: userId, deletedAt: null },
			select: { isTwoFactorEnabled: true },
		});

		if (!user?.isTwoFactorEnabled) return true;

		const rawSudoToken = req.cookies?.['sudoToken'] as string | undefined;
		if (!rawSudoToken)
			throw new ForbiddenException(ERROR_MESSAGES.TWO_FACTOR.SUDO_REQUIRED);

		const hashedToken = hashToken(rawSudoToken);
		const cachedUserId = await this.redisService.get(
			REDIS_KEYS.SUDO_TOKEN(hashedToken),
		);

		if (!cachedUserId || cachedUserId !== userId)
			throw new ForbiddenException(ERROR_MESSAGES.TWO_FACTOR.SUDO_REQUIRED);

		return true;
	}
}
