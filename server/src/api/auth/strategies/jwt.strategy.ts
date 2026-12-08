import { EnvService } from '@infra/env/env.service';
import { RedisService } from '@infra/redis/redis.service';
import { COOKIE_KEYS } from '@libs/constants/cookie-key.constants';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { REDIS_KEYS } from '@libs/constants/redis-keys.constants';
import { JwtPayload } from '@libs/types/jwt-payload.types';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
	constructor(
		private readonly envService: EnvService,
		private readonly redisService: RedisService,
	) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				(request: Request) => {
					const token = request?.cookies[COOKIE_KEYS.ACCESS_TOKEN] as
						string | undefined;
					return token || null;
				},
			]),
			secretOrKey: envService.get('JWT_ACCESS_SECRET'),
		});
	}

	public async validate(payload: JwtPayload): Promise<JwtPayload> {
		const isBlocked = await this.redisService.existsAny([
			REDIS_KEYS.JWT_BLACKLIST(payload.jti),
			REDIS_KEYS.SESSION_BLACKLIST(payload.sessionId),
		]);

		if (isBlocked)
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.INVALID_SESSION);

		return payload;
	}
}
