import { memoryStorage } from "multer";
import { BadRequestException } from "@nestjs/common";

export const multerConfig = {

    storage: memoryStorage(),

    fileFilter: (_, file, callback) => {

        if (!file.mimetype.startsWith('image/')) {

            return callback(
                new BadRequestException(
                    'Only images are allowed'
                ),
                false,
            );

        }

        callback(null,true);
    },

    limits:{
        fileSize: 5 * 1024 * 1024,
    }

};