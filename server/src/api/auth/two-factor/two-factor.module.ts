import { Module } from '@nestjs/common';
import { CookieModule } from '../cookie/cookie.module';
import { SessionModule } from '../session/session.module';
import { TwoFactorController } from './controllers/two-factor.controller';
import { TwoFactorEncryptionService } from './services/two-factor-encryption.service';
import { TwoFactorService } from './services/two-factor.service';

@Module({
	controllers: [TwoFactorController],
	providers: [TwoFactorService, TwoFactorEncryptionService],
	imports: [SessionModule, CookieModule],
	exports: [TwoFactorService],
})
export class TwoFactorModule {}
