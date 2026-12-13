import { IsBoolean } from 'class-validator';

export class UpdateWorkerDto {
  @IsBoolean() isActive: boolean;
}
