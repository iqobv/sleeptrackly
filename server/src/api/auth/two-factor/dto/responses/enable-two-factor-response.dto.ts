import { Expose } from 'class-transformer';

export class EnableTwoFactorResponseDto {
	@Expose() recoveryCodes: string[];
}
