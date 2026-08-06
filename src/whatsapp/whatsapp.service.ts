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
        // 1. وضع التطوير (لتوفير رصيد الـ API أثناء البرمجة)
        if (this.config.get('WHATSAPP_ENABLED') !== 'true') {
            this.logger.warn(
                `[DEV MODE] WhatsApp skipped | Phone: ${phone} | Message: ${message}`,
            );
            return { success: true, mock: true, devCode: message.match(/\d{4,6}/)?.[0] || 'N/A' };
        }

        // 2. تنسيق الرقم السوري بشكل ذكي وشامل
        let formattedPhone = phone.replace(/\s+/g, '').replace(/-/g, ''); // إزالة المسافات والشرطات

        if (formattedPhone.startsWith('+963')) {
            // الرقم صحيح بالفعل
        } else if (formattedPhone.startsWith('09')) {
            formattedPhone = '+963' + formattedPhone.slice(1);
        } else if (formattedPhone.startsWith('9') && formattedPhone.length === 10) {
            formattedPhone = '+963' + formattedPhone;
        } else {
            this.logger.error(`Invalid phone format: ${phone}`);
            throw new InternalServerErrorException({
                code: 'INVALID_PHONE_FORMAT',
                message: 'صيغة رقم الهاتف غير صحيحة',
            });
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
                `✅ WhatsApp sent successfully to ${formattedPhone}`,
            );

            return response.data;
        } catch (error: any) {
            this.logger.error(
                `❌ WhatsApp sending failed for ${formattedPhone}`,
                error?.response?.data || error.message,
            );

            // ملاحظة: في حالة إعادة تعيين كلمة المرور، قد تفضل عدم رمي خطأ يوقف العملية بالكامل
            // بل إرجاع تحذير، لكن رمي الخطأ هنا مقبول إذا كنت تريد إخبار المستخدم بفشل الإرسال فوراً.
            throw new InternalServerErrorException({
                code: 'WHATSAPP_SEND_FAILED',
                message: 'فشل في إرسال رسالة الواتساب، يرجى المحاولة لاحقاً',
            });
        }
    }
}