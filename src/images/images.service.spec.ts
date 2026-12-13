import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';

describe('Images safety checks', () => {
  it('handles missing uploadedFiles gracefully without TypeError crash', async () => {
    const prismaMock = {} as PrismaService;
    const storageMock = {} as SupabaseStorageService;
    const service = new ImagesService(prismaMock, storageMock);
    const controller = new ImagesController(service);

    const user = { sub: 'user-1', phone: '0999123456', role: UserRole.user };
    const req = {
      headers: {},
      socket: { remoteAddress: '127.0.0.1' },
    } as unknown as Request;

    await expect(
      controller.uploadImages('listing-1', user, undefined, req),
    ).rejects.toThrow(BadRequestException);

    await expect(
      controller.replaceImages(
        'listing-1',
        user,
        { imageIds: ['11111111-1111-4111-8111-111111111111'] },
        undefined,
        req,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects deleting an image that belongs to a different listing', async () => {
    const txMock = {
      listingImage: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'img-1',
          listingId: 'other-listing',
          imageUrl: 'https://example.com/a.jpg',
        }),
      },
    };
    const prismaMock = {
      $transaction: jest.fn(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      ),
    } as unknown as PrismaService;
    const service = new ImagesService(prismaMock, {} as SupabaseStorageService);

    await expect(
      service.deleteImage('listing-1', 'img-1', 'user-1'),
    ).rejects.toThrow(NotFoundException);
  });
});
