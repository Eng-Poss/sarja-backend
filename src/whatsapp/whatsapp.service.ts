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
      // Already in international format
    } else if (formattedPhone.startsWith('9') && formattedPhone.length === 9) {
      formattedPhone = '963' + formattedPhone;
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
      const response = await firstValueFrom(
        this.http.get<unknown>(apiUrl, {
          timeout: 10_000,
          params: {
            api_key: apiKey,
            type: 'text',
            phone: formattedPhone,
            message,
          },
        }),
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
