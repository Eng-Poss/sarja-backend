import { IsNotEmpty, IsString } from 'class-validator';
export class UpdateCarModelDto {
  @IsString() @IsNotEmpty() name: string;
}
