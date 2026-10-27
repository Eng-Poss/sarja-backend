import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, Min } from 'class-validator';

export class PriceDto {
  @ApiProperty({
    enum: Currency,
    example: Currency.Dollar,
    description: 'Price Currency (Dollar or lira)',
  })
  @Transform(({ value, obj }) => {
    const val = value ?? obj?.currency;
    if (typeof val === 'string') {
      const lower = val.trim().toLowerCase();
      if (lower === 'dollar' || lower === 'usd') return Currency.Dollar;
      if (lower === 'lira' || lower === 'syp') return Currency.lira;
    }
    return val;
  })
  @IsNotEmpty({ message: 'Price Currency is required' })
  @IsEnum(Currency, { message: 'Currency must be either Dollar or lira' })
  Currency: Currency;

  @ApiProperty({
    example: 15000,
    description: 'Numeric price Value',
  })
  @Transform(({ value, obj }) => {
    const val = value !== undefined ? value : obj?.value;
    return val !== undefined && val !== null ? Number(val) : val;
  })
  @IsNotEmpty({ message: 'Price Value is required' })
  @IsNumber({}, { message: 'Price Value must be a number' })
  @Min(0, { message: 'Price Value cannot be negative' })
  Value: number;
}
