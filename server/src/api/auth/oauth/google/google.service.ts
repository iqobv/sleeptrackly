import { TokensDto } from '@api/auth/dto/responses/tokens.dto';
import { Platform } from '@generated/prisma/enums';
import { EnvService } from '@infra/env/env.service';
import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { ClientInfoDto } from '@libs/dto/client-info.dto';
import {
	forwardRef,
	Inject,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { AuthService } from '../../auth.service';
import { GoogleOneTapDto } from './dto/google-one-tap.dto';

@Injectable()
export class GoogleService {
	private readonly googleClient: OAuth2Client;
	private readonly googleClientId: string;

	constructor(
		@Inject(forwardRef(() => AuthService))
		private readonly authService: AuthService,
		private readonly envService: EnvService,
	) {
		this.googleClientId = envService.get('GOOGLE_CLIENT_ID');
		this.googleClient = new OAuth2Client(this.googleClientId);
	}

	public async verifyOneTapToken(
		dto: GoogleOneTapDto,
		clientInfo: ClientInfoDto,
		platform?: Platform,
	): Promise<TokensDto> {
		const { credential } = dto;

		try {
			const ticket = await this.googleClient.verifyIdToken({
				idToken: credential,
				audience: this.googleClientId,
			});

			const payload = ticket.getPayload();

			if (!payload || !payload.email || !payload.sub) {
				throw new UnauthorizedException(
					ERROR_MESSAGES.AUTH.INVALID_GOOGLE_TOKEN,
				);
			}

			return await this.authService.validateOAuthLogin(
				{
					provider: 'google',
					providerId: payload.sub,
					email: payload.email,
					avatarUrl: payload.picture,
					username: 'NO_USERNAME',
				},
				clientInfo,
				platform,
			);
		} catch {
			throw new UnauthorizedException(ERROR_MESSAGES.AUTH.INVALID_GOOGLE_TOKEN);
		}
	}
}
