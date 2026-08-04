    import {
        Injectable,
        InternalServerErrorException,
        Logger,
    } from '@nestjs/common';
    import { HttpService } from '@nestjs/axios';
    import { ConfigService } from '@nestjs/config';
    import { firstValueFrom } from 'rxjs';
    
    @Injectable()
    export class WhatsappService {
        private readonly logger = new Logger(WhatsappService.name);
    
        constructor(
        private readonly http: HttpService,
        private readonly config: ConfigService,
        ) {}
    
        async sendMessage(phone: string, message: string) {
        // وضع التطوير
        if (this.config.get('WHATSAPP_ENABLED') !== 'true') {
            this.logger.warn(
            `[DEV MODE] WhatsApp skipped | Phone: ${phone} | Message: ${message}`,
            );
    
            return {
            success: true,
            mock: true,
            };
        }
    
        // تحويل الرقم السوري إلى صيغة دولية
        let formattedPhone = phone;
    
        if (formattedPhone.startsWith('0')) {
            formattedPhone = '+963' + formattedPhone.slice(1);
        }
    
        const baseUrl = this.config.get<string>('BAYAN_API_URL');
        const apiKey = this.config.get<string>('BAYAN_API_KEY');
    
        try {
            const response = await firstValueFrom(
            this.http.post(
                `${baseUrl}/whatsapp/send`,
                {
                phone: formattedPhone,
                type: 'text',
                message,
                },
                {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
                },
            ),
            );
    
            this.logger.log(
            `WhatsApp sent to ${formattedPhone}: ${JSON.stringify(response.data)}`,
            );
    
            return response.data;
        } catch (error: any) {
            this.logger.error(
            `WhatsApp sending failed for ${formattedPhone}`,
            error?.response?.data || error.message,
            );
    
            throw new InternalServerErrorException({
            code: 'WHATSAPP_SEND_FAILED',
            message: 'Failed to send WhatsApp message',
            });
        }
        }
    }