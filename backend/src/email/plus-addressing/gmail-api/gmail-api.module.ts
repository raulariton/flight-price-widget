import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { GoogleAuthController } from "./gmail-api.controller.ts";
import { GoogleAuthService } from "./google-auth.service.ts";
import { GmailClientService } from "./gmail-client.service.ts";
import { GoogleTokenStore } from "./google-token-store.service.ts";
import { GoogleCredential } from "./entities/google-credential.entity.ts";

@Module({
    imports: [TypeOrmModule.forFeature([GoogleCredential])],
    controllers: [GoogleAuthController],
    providers: [GoogleAuthService, GmailClientService, GoogleTokenStore],
    exports: [GmailClientService],
})
export class GmailApiModule {}
