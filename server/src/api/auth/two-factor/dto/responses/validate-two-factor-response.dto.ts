import { Expose } from "class-transformer";

export class ValidateTwoFactorResponseDto {
	@Expose() isValid: boolean;
}
