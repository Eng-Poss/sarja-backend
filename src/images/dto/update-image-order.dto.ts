import { Transform } from 'class-transformer';
import { ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class ReplaceImagesDto {
  @Transform(({ value }: { value: unknown }) => {
    if (Array.isArray(value)) return value as unknown[];
    if (typeof value === 'string') return [value];
    return value;
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  imageIds: string[];
}
