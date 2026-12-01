import { IsString, MaxLength, MinLength } from 'class-validator';

export class RecoveryCodeDto {
	@IsString()
	@MinLength(6)
	@MaxLength(20)
	code: string;
}
