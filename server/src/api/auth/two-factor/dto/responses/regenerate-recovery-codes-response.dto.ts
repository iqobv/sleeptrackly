import { Expose } from 'class-transformer';

export class RegenerateRecoveryCodesResponseDto {
	@Expose() recoveryCodes: string[];
}
