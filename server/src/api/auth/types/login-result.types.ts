import { LoginServiceResponseDto } from '../dto/responses/login-response.dto';

export type LoginResult =
	| { requires2fa: true; mfaToken: string; mfaTtlSeconds: number }
	| ({ requires2fa: false } & LoginServiceResponseDto);
