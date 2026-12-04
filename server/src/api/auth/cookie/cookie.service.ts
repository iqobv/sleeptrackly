import { authEnvSchema } from '@config/schemas/auth.schema';
import { EnvService } from '@infra/env/env.service';
import { COOKIE_KEYS } from '@libs/constants/cookie-key.constants';
import { Injectable } from '@nestjs/common';
import { CookieOptions, Response } from 'express';
import ms, { StringValue } from 'ms';

@Injectable()
export class CookieService {
	constructor(private readonly envService: EnvService) {}

	private getCookieOptions(maxAge: StringValue | number): CookieOptions {
		const config = this.envService.getGroup(authEnvSchema);

		const domain =
			config.COOKIE_DOMAIN === 'localhost' ? undefined : config.COOKIE_DOMAIN;

		return {
			domain,
			maxAge: typeof maxAge === 'string' ? ms(maxAge) : maxAge,
			httpOnly: config.COOKIE_HTTP_ONLY,
			secure: config.COOKIE_SECURE,
			sameSite: config.COOKIE_SAME_SITE,
		};
	}

	public setAuthCookies(
		res: Response,
		accessToken: string,
		refreshToken: string,
	): void {
		this.setCookie(res, COOKIE_KEYS.ACCESS_TOKEN, accessToken, '15m');
		this.setCookie(res, COOKIE_KEYS.REFRESH_TOKEN, refreshToken, '30d');
	}

	public clearAuthCookies(res: Response): void {
		this.clearCookie(res, COOKIE_KEYS.ACCESS_TOKEN);
		this.clearCookie(res, COOKIE_KEYS.REFRESH_TOKEN);
	}

	public setCookie(
		res: Response,
		name: string,
		value: string,
		maxAge: StringValue | number,
	): void {
		const options = this.getCookieOptions(maxAge);
		res.cookie(name, value, options);
	}

	public clearCookie(res: Response, name: string): void {
		const clearOptions = this.getCookieOptions(0);
		res.cookie(name, '', clearOptions);
	}
}
