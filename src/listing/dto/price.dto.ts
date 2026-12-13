import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, Min } from 'class-validator';
import { normalizeCurrencyInput } from './currency.transform';

export class PriceDto {
  @ApiProperty({
    enum: Currency,
    example: Currency.Dollar,
    description: 'Price Currency (Dollar or lira)',
  })
  @Transform(
    ({ value, obj }: { value: unknown; obj: Record<string, unknown> }) =>
      normalizeCurrencyInput(value, obj?.currency),
  )
  @IsNotEmpty({ message: 'Price Currency is required' })
  @IsEnum(Currency, { message: 'Currency must be either Dollar or lira' })
  Currency: Currency;

  @ApiProperty({
    example: 15000,
    description: 'Numeric price Value',
  })
  @Transform(
    ({ value, obj }: { value: unknown; obj: Record<string, unknown> }) => {
      const val = value !== undefined ? value : obj?.value;
      return val !== undefined && val !== null ? Number(val) : val;
    },
  )
  @IsNotEmpty({ message: 'Price Value is required' })
  @IsNumber({}, { message: 'Price Value must be a number' })
  @Min(0, { message: 'Price Value cannot be negative' })
  Value: number;
}
