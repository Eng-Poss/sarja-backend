    import { IsArray, IsString, IsUUID } from 'class-validator';

    export class UpdateImageOrderDto {
    @IsArray()
    @IsString({ each: true })
    @IsUUID('4', { each: true, message: 'Each image ID must be a valid UUID' })
    imageIds: string[]; // مصفوفة تحتوي على معرفات الصور بالترتيب الجديد المطلوب
    }