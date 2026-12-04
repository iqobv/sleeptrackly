import { Expose } from 'class-transformer';

export class RecoveryCodeCountResponseDto {
	@Expose() count: number;
}
