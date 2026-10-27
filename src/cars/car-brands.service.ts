import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCarBrandDto } from './create-car-brand.dto';
import { UpdateCarBrandDto } from './update-car-brand.dto';
import { CarClass } from '@prisma/client';

@Injectable()
export class CarBrandsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.carBrand.findMany({
      orderBy: { name: 'asc' },
      include: { models: { orderBy: { name: 'asc' } } },
    });
  }

  async create(dto: CreateCarBrandDto) {
    const exists = await this.prisma.carBrand.findUnique({ where: { name: dto.name } });
    if (exists) throw new ConflictException('Brand already exists');
    return this.prisma.carBrand.create({ data: { name: dto.name } });
  }

  async update(id: string, dto: UpdateCarBrandDto) {
    const brand = await this.prisma.carBrand.findUnique({ where: { id } });
    if (!brand) throw new NotFoundException('Brand not found');
    const exists = await this.prisma.carBrand.findFirst({ where: { name: dto.name, NOT: { id } } });
    if (exists) throw new ConflictException('Brand name already in use');
    return this.prisma.carBrand.update({ where: { id }, data: { name: dto.name } });
  }

  async remove(id: string) {
    const brand = await this.prisma.carBrand.findUnique({ where: { id }, include: { models: true, carDetails: true } });
    if (!brand) throw new NotFoundException('Brand not found');
    if (brand.models.length > 0 || brand.carDetails.length > 0) throw new ConflictException('Cannot delete, brand is in use');
    return this.prisma.carBrand.delete({ where: { id } });
  }

  async getHierarchyByBodyType(bodyType: string) {
    if (!Object.values(CarClass).includes(bodyType as CarClass)) {
      throw new BadRequestException('Invalid body type');
    }

    const brands = await this.prisma.carBrand.findMany({
      where: {
        models: {
          some: {
            bodyTypes: {
              has: bodyType as CarClass, // ✅ البحث داخل المصفوفة
            },
          },
        },
      },
      include: {
        models: {
          where: {
            bodyTypes: {
              has: bodyType as CarClass, // ✅ فلترة الموديلات الداخلية أيضاً
            },
          },
          orderBy: { name: 'asc' },
          select: { id: true, name: true, bodyTypes: true }, // إرجاع المصفوفة للفرونت إند (اختياري)
        },
      },
      orderBy: { name: 'asc' },
    });

    return {
      bodyType,
      brands: brands.map((brand) => ({
        id: brand.id,
        name: brand.name,
        models: brand.models.map(m => ({ id: m.id, name: m.name })),
      })),
    };
  }
}
