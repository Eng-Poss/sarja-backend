    import { IsArray, ArrayMinSize, IsUUID } from 'class-validator';

    export class ReplaceImagesDto {
    @IsArray()
    @ArrayMinSize(1)
    @IsUUID('4', { each: true })
    imageIds: string[];
    }