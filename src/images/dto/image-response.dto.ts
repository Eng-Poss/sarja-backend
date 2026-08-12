import { ApiProperty } from '@nestjs/swagger';

export class ImageResponseDto {
  @ApiProperty({
    example: '51b3c9f2-8456-4d2b-aeb9-7cb2d6a0ef42',
  })
  id: string;

  @ApiProperty({
    example: 'https://supabase.co/storage/image.jpg',
  })
  imageUrl: string;

  @ApiProperty({
    example: 0,
  })
  orderIndex: number;
}
