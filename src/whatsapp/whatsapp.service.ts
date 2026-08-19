import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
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
    // 1. وضع التطوير
    if (this.config.get('WHATSAPP_ENABLED') !== 'true') {
      this.logger.warn(
        `[DEV MODE] WhatsApp skipped | Phone: ${phone} | Message: ${message}`,
      );
      return {
        success: true,
        mock: true,
        devCode: message.match(/\d{4,6}/)?.[0] || 'N/A',
      };
    }

    // 2. تنسيق الرقم السوري ليطابق طريقة "بيان ماسترز" (مثال: 963969004610)
    let formattedPhone = phone.replace(/\s+/g, '').replace(/-/g, '').replace(/\+/g, '');

    if (formattedPhone.startsWith('09') && formattedPhone.length === 10) {
      formattedPhone = '963' + formattedPhone.slice(1); // 09... -> 9639...
    } else if (formattedPhone.startsWith('9639') && formattedPhone.length === 12) {
      // الرقم صحيح بالفعل
    } else if (formattedPhone.startsWith('9') && formattedPhone.length === 9) {
      formattedPhone = '963' + formattedPhone; // 9... -> 9639...
    } else {
      this.logger.error(`Invalid phone format: ${phone}`);
      throw new BadRequestException({
        code: 'INVALID_PHONE_FORMAT',
        message: 'صيغة رقم الهاتف غير صحيحة',
      });
    }

    const apiUrl = this.config.get<string>('BAYAN_API_URL') || '';
    if (!apiUrl) {
      this.logger.error('BAYAN_API_URL is not defined in the configuration');
      throw new InternalServerErrorException({
        code: 'MISSING_API_URL',
        message: 'API URL is missing in the configuration',
      });
    }
    const apiKey = this.config.get<string>('BAYAN_API_KEY');

    try {
      // 3. إرسال الطلب بطريقة GET مع Query Parameters (حسب الرابط الذي أرسلوه لك)
      const response = await firstValueFrom(
        this.http.get(apiUrl, {
          params: {
            api_key: apiKey,
            type: 'text',
            phone: formattedPhone,
            message: message,
          },
        }),
      );

      this.logger.log(`✅ WhatsApp sent successfully to ${formattedPhone}`);
      return response.data;
      
    } catch (error: any) {
      this.logger.error(
        `❌ WhatsApp sending failed for ${formattedPhone}`,
        error?.response?.data || error.message,
      );

      throw new InternalServerErrorException({
        code: 'WHATSAPP_SEND_FAILED',
        message: 'فشل في إرسال رسالة الواتساب، يرجى المحاولة لاحقاً',
      });
    }
  }
}