import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCarModelDto } from './create-car-model.dto';
import { UpdateCarModelDto } from './update-car-model.dto';
import { CarClass } from '@prisma/client';

@Injectable()
export class CarModelsService {
  constructor(private prisma: PrismaService) {}

  async create(brandId: string, dto: CreateCarModelDto) {
    const brand = await this.prisma.carBrand.findUnique({ where: { id: brandId } });
    if (!brand) throw new NotFoundException('Brand not found');
    const exists = await this.prisma.carModel.findFirst({ where: { brandId, name: dto.name } });
    if (exists) throw new ConflictException('Model already exists for this brand');
    return this.prisma.carModel.create({ data: { brandId, name: dto.name } });
  }

  async update(id: string, dto: UpdateCarModelDto) {
    const model = await this.prisma.carModel.findUnique({ where: { id } });
    if (!model) throw new NotFoundException('Model not found');
    const exists = await this.prisma.carModel.findFirst({ where: { brandId: model.brandId, name: dto.name, NOT: { id } } });
    if (exists) throw new ConflictException('Model name already in use');
    return this.prisma.carModel.update({ where: { id }, data: { name: dto.name } });
  }

  async remove(id: string) {
    const model = await this.prisma.carModel.findUnique({ where: { id }, include: { carDetails: true } });
    if (!model) throw new NotFoundException('Model not found');
    if (model.carDetails.length > 0) throw new ConflictException('Cannot delete, model is in use');
    return this.prisma.carModel.delete({ where: { id } });
  }

  async findAllByBrand(brandId: string, bodyType?: string) {
    const brand = await this.prisma.carBrand.findUnique({ where: { id: brandId } });
    if (!brand) throw new NotFoundException('Brand not found');

    // التحقق من صحة الـ bodyType إذا تم إرساله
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