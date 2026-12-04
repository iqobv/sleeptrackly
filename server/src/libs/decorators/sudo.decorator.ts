import { ERROR_MESSAGES } from '@libs/constants/error-messages.constants';
import { SudoGuard } from '@libs/guards/sudo.guard';
import { applyDecorators, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiErrorResponse } from './api-response.decorator';

const errorResponse = ApiErrorResponse(
	HttpStatus.UNAUTHORIZED,
	ERROR_MESSAGES.TWO_FACTOR.SUDO_REQUIRED,
);

export function Sudo(): ReturnType<typeof applyDecorators> {
	return applyDecorators(UseGuards(SudoGuard), errorResponse);
}
