import { BadRequestException } from '@nestjs/common';

export interface ValidatedImageInfo {
  extension: 'jpg' | 'png' | 'webp' | 'gif';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';
}

const ALLOWED_IMAGE_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

/**
 * Checks whether a MIME type belongs to the allowed raster image formats.
 * Explicitly rejects image/svg+xml and non-image MIME types.
 */
export function isAllowedImageMimeType(mimetype: string): boolean {
  return ALLOWED_IMAGE_MIME_TYPES.has(mimetype.toLowerCase());
}

/**
 * Inspects file magic bytes to verify the uploaded buffer is a real raster image
 * (JPEG, PNG, GIF, or WEBP) and returns a safe extension + MIME type.
 */
export function validateImageBuffer(
  file: Express.Multer.File,
): ValidatedImageInfo {
  const buf = file?.buffer;
  if (!buf || buf.length < 12) {
    throw new BadRequestException('Invalid or empty image file');
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { extension: 'png', mimeType: 'image/png' };
  }

  // GIF: "GIF87a" or "GIF89a"
  const gifHeader = buf.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return { extension: 'gif', mimeType: 'image/gif' };
  }

  // WEBP: "RIFF" + 4 bytes + "WEBP"
  const riff = buf.subarray(0, 4).toString('ascii');
  const webp = buf.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { extension: 'webp', mimeType: 'image/webp' };
  }

  throw new BadRequestException(
    'Unsupported or corrupted image file. Allowed formats: JPEG, PNG, WEBP, GIF',
  );
}
