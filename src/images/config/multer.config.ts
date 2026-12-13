import { BadRequestException } from '@nestjs/common';
import { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { memoryStorage } from 'multer';
import { isAllowedImageMimeType } from 'src/common/utils/image-validation.util';

export const multerConfig: MulterOptions = {
  storage: memoryStorage(),

  fileFilter: (_req, file, callback) => {
    if (!isAllowedImageMimeType(file.mimetype)) {
      return callback(
        new BadRequestException(
          'Only JPEG, PNG, WEBP, and GIF images are allowed',
        ),
        false,
      );
    }

    callback(null, true);
  },

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 20,
  },
};
