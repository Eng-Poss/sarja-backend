import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import { validateImageBuffer } from 'src/common/utils/image-validation.util';

@Injectable()
export class SupabaseStorageService {
  private supabase: SupabaseClient | null = null;

  constructor(private readonly config: ConfigService) {}

  private getClient(): { client: SupabaseClient; bucket: string } {
    const url = this.config.get<string>('SUPABASE_URL');
    const key = this.config.get<string>('SUPABASE_KEY');
    const bucket = this.config.get<string>('SUPABASE_BUCKET');

    if (!url || !key || !bucket) {
      throw new InternalServerErrorException(
        'Storage configuration is missing',
      );
    }

    if (!this.supabase) {
      this.supabase = createClient(url, key);
    }

    return { client: this.supabase, bucket };
  }

  async uploadImage(file: Express.Multer.File): Promise<string> {
    const validated = validateImageBuffer(file);
    const { client, bucket } = this.getClient();
    const filename = `${randomUUID()}.${validated.extension}`;

    const { error } = await client.storage
      .from(bucket)
      .upload(filename, file.buffer, {
        contentType: validated.mimeType,
      });

    if (error) {
      throw error;
    }

    const { data } = client.storage.from(bucket).getPublicUrl(filename);
    return data.publicUrl;
  }

  async deleteImage(imageUrl: string): Promise<void> {
    const filename = this.extractObjectPath(imageUrl);
    if (!filename) return;

    const { client, bucket } = this.getClient();
    const { error } = await client.storage.from(bucket).remove([filename]);

    if (error) {
      throw error;
    }
  }

  private extractObjectPath(imageUrl: string): string | null {
    if (!imageUrl) return null;
    try {
      const parsed = new URL(imageUrl);
      const segments = parsed.pathname.split('/').filter(Boolean);
      const last = segments[segments.length - 1];
      return last ? decodeURIComponent(last) : null;
    } catch {
      const cleaned = imageUrl.split('?')[0];
      const last = cleaned.split('/').pop();
      return last || null;
    }
  }
}
