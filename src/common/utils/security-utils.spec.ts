import { BadRequestException } from '@nestjs/common';
import {
  isAllowedImageMimeType,
  validateImageBuffer,
} from './image-validation.util';
import { getPhoneLookupCandidates, normalizePhone } from './phone.util';

describe('Security & Validation Utilities', () => {
  describe('normalizePhone & getPhoneLookupCandidates', () => {
    it('normalizes Syrian phone variants to canonical 09XXXXXXXX', () => {
      expect(normalizePhone('+963 999-123-456')).toBe('0999123456');
      expect(normalizePhone('963999123456')).toBe('0999123456');
      expect(normalizePhone('999123456')).toBe('0999123456');
      expect(normalizePhone('0999123456')).toBe('0999123456');
    });

    it('provides lookup candidates for legacy formats', () => {
      const candidates = getPhoneLookupCandidates('0999123456');
      expect(candidates).toContain('0999123456');
      expect(candidates).toContain('963999123456');
      expect(candidates).toContain('+963999123456');
    });
  });

  describe('Image validation', () => {
    it('blocks SVG and non-image MIME types', () => {
      expect(isAllowedImageMimeType('image/svg+xml')).toBe(false);
      expect(isAllowedImageMimeType('text/html')).toBe(false);
      expect(isAllowedImageMimeType('image/jpeg')).toBe(true);
      expect(isAllowedImageMimeType('image/png')).toBe(true);
    });

    it('accepts valid PNG and JPEG magic bytes', () => {
      const pngBuffer = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      ]);
      const jpegBuffer = Buffer.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
      ]);

      expect(
        validateImageBuffer({ buffer: pngBuffer } as Express.Multer.File),
      ).toEqual({ extension: 'png', mimeType: 'image/png' });

      expect(
        validateImageBuffer({ buffer: jpegBuffer } as Express.Multer.File),
      ).toEqual({ extension: 'jpg', mimeType: 'image/jpeg' });
    });

    it('rejects spoofed HTML/SVG payload claiming to be an image', () => {
      const svgPayload = Buffer.from('<svg onload="alert(1)"></svg>');
      expect(() =>
        validateImageBuffer({ buffer: svgPayload } as Express.Multer.File),
      ).toThrow(BadRequestException);
    });
  });
});
