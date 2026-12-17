import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { isAxiosError } from 'axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async sendMessage(phone: string, message: string): Promise<unknown> {
    // 1. وضع التطوير (Dev Mode)
    if (this.config.get<string>('WHATSAPP_ENABLED') !== 'true') {
      const isDev = this.config.get<string>('NODE_ENV') !== 'production';
      this.logger.warn(
        `[DEV MODE] WhatsApp skipped | Phone: ${phone}${isDev ? ` | Message: ${message}` : ''}`,
      );
      return {
        success: true,
        mock: true,
        ...(isDev && { devCode: message.match(/\d{4,6}/)?.[0] || 'N/A' }),
      };
    }

    // 2. تنسيق رقم الهاتف (نفس المنطق القديم الممتاز)
    let formattedPhone = phone
      .replace(/\s+/g, '')
      .replace(/-/g, '')
      .replace(/\+/g, '');

    if (formattedPhone.startsWith('09') && formattedPhone.length === 10) {
      formattedPhone = '963' + formattedPhone.slice(1);
    } else if (
      formattedPhone.startsWith('9639') &&
      formattedPhone.length === 12
    ) {
      // التنسيق الدولي صحيح بالفعل
    } else if (formattedPhone.startsWith('9') && formattedPhone.length === 9) {
      formattedPhone = '963' + formattedPhone;
    } else {
      this.logger.error(`Invalid phone format: ${phone}`);
      throw new BadRequestException({
        code: 'INVALID_PHONE_FORMAT',
        message: 'صيغة رقم الهاتف غير صحيحة',
      });
    }

    // 3. إعدادات الـ API الجديد
    const apiUrl = this.config.get<string>('WHATSAPP_API_URL') || 'https://wa.moonesmezher.com/v1/messages';
    const apiKey = this.config.get<string>('WHATSAPP_API_KEY');

    if (!apiKey) {
      this.logger.error('WHATSAPP_API_KEY is not defined in the configuration');
      throw new InternalServerErrorException({
        code: 'MISSING_API_KEY',
        message: 'مفتاح API غير موجود في الإعدادات',
      });
    }

    // 4. إرسال الطلب (POST مع JSON Body و Headers الجديدة)
    try {
      const response = await firstValueFrom(
        this.http.post(
          apiUrl,
          {
            to: formattedPhone,
            text: message,
          },
          {
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Idempotency-Key': `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`, // لمنع الإرسال المكرر
              'Content-Type': 'application/json',
            },
            timeout: 10_000,
          }
        )
      );

      this.logger.log(`WhatsApp sent successfully to ${formattedPhone}`);
      return response.data;
    } catch (error: unknown) {
      const detail = isAxiosError(error)
        ? JSON.stringify(error.response?.data ?? error.message)
        : error instanceof Error
          ? error.message
          : String(error);

      this.logger.error(
        `WhatsApp sending failed for ${formattedPhone}`,
        detail,
      );

      throw new InternalServerErrorException({
        code: 'WHATSAPP_SEND_FAILED',
        message: 'فشل في إرسال رسالة الواتساب، يرجى المحاولة لاحقاً',
      });
    }
  }
}