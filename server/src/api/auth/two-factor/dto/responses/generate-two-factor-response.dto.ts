import { Expose } from 'class-transformer';

export class GenerateTwoFactorResponseDto {
	@Expose() otpUrl: string;
	@Expose() secret: string;
}
