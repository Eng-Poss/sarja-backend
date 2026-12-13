import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CarClass } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCarModelDto } from './create-car-model.dto';
import { UpdateCarModelDto } from './update-car-model.dto';

@Injectable()
export class CarModelsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(brandId: string, dto: CreateCarModelDto) {
    const brand = await this.prisma.carBrand.findUnique({
      where: { id: brandId },
    });
    if (!brand) throw new NotFoundException('Brand not found');
    const exists = await this.prisma.carModel.findFirst({
      where: { brandId, name: dto.name },
    });
    if (exists) {
      throw new ConflictException('Model already exists for this brand');
    }
    return this.prisma.carModel.create({
      data: { brandId, name: dto.name },
    });
  }

  async update(brandId: string, id: string, dto: UpdateCarModelDto) {
    const model = await this.prisma.carModel.findUnique({ where: { id } });
    if (!model || model.brandId !== brandId) {
      throw new NotFoundException('Model not found');
    }
    const exists = await this.prisma.carModel.findFirst({
      where: { brandId: model.brandId, name: dto.name, NOT: { id } },
    });
    if (exists) throw new ConflictException('Model name already in use');
    return this.prisma.carModel.update({
      where: { id },
      data: { name: dto.name },
    });
  }

  async remove(brandId: string, id: string) {
    const model = await this.prisma.carModel.findUnique({
      where: { id },
      include: {
        _count: { select: { carDetails: true } },
      },
    });
    if (!model || model.brandId !== brandId) {
      throw new NotFoundException('Model not found');
    }
    if (model._count.carDetails > 0) {
      throw new ConflictException('Cannot delete, model is in use');
    }
    return this.prisma.carModel.delete({ where: { id } });
  }

  async findAllByBrand(brandId: string, bodyType?: string) {
    const brand = await this.prisma.carBrand.findUnique({
      where: { id: brandId },
    });
    if (!brand) throw new NotFoundException('Brand not found');

    if (bodyType && !Object.values(CarClass).includes(bodyType as CarClass)) {
      throw new BadRequestException('Invalid body type');
    }

    return this.prisma.carModel.findMany({
      where: {
        brandId,
        ...(bodyType && {
          bodyTypes: {
            has: bodyType as CarClass,
          },
        }),
      },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, bodyTypes: true },
    });
  }
}
