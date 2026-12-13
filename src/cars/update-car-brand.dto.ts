import { IsNotEmpty, IsString } from 'class-validator';
export class UpdateCarBrandDto {
  @IsString() @IsNotEmpty() name: string;
}
