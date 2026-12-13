import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCarBrandDto } from './create-car-brand.dto';
import { UpdateCarBrandDto } from './update-car-brand.dto';

@Injectable()
export class CarBrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.carBrand.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async create(dto: CreateCarBrandDto) {
    const exists = await this.prisma.carBrand.findUnique({
      where: { name: dto.name },
    });
    if (exists) throw new ConflictException('Brand already exists');
    return this.prisma.carBrand.create({ data: { name: dto.name } });
  }

  async update(id: string, dto: UpdateCarBrandDto) {
    const brand = await this.prisma.carBrand.findUnique({ where: { id } });
    if (!brand) throw new NotFoundException('Brand not found');
    const exists = await this.prisma.carBrand.findFirst({
      where: { name: dto.name, NOT: { id } },
    });
    if (exists) throw new ConflictException('Brand name already in use');
    return this.prisma.carBrand.update({
      where: { id },
      data: { name: dto.name },
    });
  }

  async remove(id: string) {
    const brand = await this.prisma.carBrand.findUnique({
      where: { id },
      include: {
        _count: {
          select: { models: true, carDetails: true },
        },
      },
    });
    if (!brand) throw new NotFoundException('Brand not found');
    if (brand._count.models > 0 || brand._count.carDetails > 0) {
      throw new ConflictException('Cannot delete, brand is in use');
    }
    return this.prisma.carBrand.delete({ where: { id } });
  }
}
