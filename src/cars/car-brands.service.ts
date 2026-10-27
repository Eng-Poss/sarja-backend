import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCarBrandDto } from './create-car-brand.dto';
import { UpdateCarBrandDto } from './update-car-brand.dto';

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

  async getBrandsByBodyType(bodyType: string) {
    const validBodyTypes = ['sedan', 'suv', 'hatchback', 'coupe', 'pickup', 'van', 'convertible'];
    if (!validBodyTypes.includes(bodyType)) {
      throw new BadRequestException('Invalid body type. Must be one of: sedan, suv, hatchback, coupe, pickup, van, convertible');
    }

    const brands = await this.prisma.carBrand.findMany({
      where: {
        models: {
          some: {
            carDetails: {
              some: {
                bodyType: bodyType as any,
              },
            },
          },
        },
      },
      include: {
        models: {
          where: {
            carDetails: {
              some: {
                bodyType: bodyType as any,
              },
            },
          },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' }, 
    });

    return {
      bodyType,
      brands: brands.map((brand) => ({
        id: brand.id,
        name: brand.name,
        models: brand.models.map((model) => ({
          id: model.id,
          name: model.name,
        })),
      })),
    };
  }
}
