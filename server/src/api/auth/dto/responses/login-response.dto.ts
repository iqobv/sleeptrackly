import { UserDto } from '@api/user/dto/user-response.dto';
import { Expose } from 'class-transformer';
import { TokensDto } from './tokens.dto';

export class TwoFactorLoginResponseDto {
	@Expose() requires2fa: boolean;
}

export class LoginServiceResponseDto extends TokensDto {
	user: UserDto;
}
