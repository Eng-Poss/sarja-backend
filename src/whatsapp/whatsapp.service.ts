    import { Injectable, Logger } from '@nestjs/common';

    @Injectable()
    export class WhatsappService {
    private readonly logger = new Logger(WhatsappService.name);

    async sendMessage(phone: string, message: string) {
        // وضع التطوير: لا يرسل أي رسالة حقيقية
        this.logger.warn(
        `[DEV MODE] WhatsApp skipped | Phone: ${phone} | Message: ${message}`,
        );

        return {
        success: true,
        mock: true,
        };
    }
    }