import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class OwnershipStatusService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const statuses = await this.prisma.ownershipStatus.findMany({
      orderBy: {
        name: 'asc',
      },
    });

    return {
      message: 'Ownership statuses retrieved successfully',
      data: {
        statuses,
      },
    };
  }
}
