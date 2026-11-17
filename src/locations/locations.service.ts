import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateGovernorateDto, UpdateGovernorateDto, CreateDistrictDto, UpdateDistrictDto, CreateVillageDto, UpdateVillageDto } from './create-location.dto';

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  // ==========================
  // Governorate (المحافظة) CRUD
  // ==========================
  createGovernorate(dto: CreateGovernorateDto) {
    return this.prisma.governorate.create({ data: dto });
  }

  findAllGovernorates() {
    return this.prisma.governorate.findMany({ 
      orderBy: { name: 'asc' },
      include: { districts: { select: { id: true, name: true } } } // اختياري: عرض المناطق التابعة
    });
  }

  async findOneGovernorate(id: number) {
    const gov = await this.prisma.governorate.findUnique({ where: { id } });
    if (!gov) throw new NotFoundException(`Governorate with ID ${id} not found`);
    return gov;
  }

  async updateGovernorate(id: number, dto: UpdateGovernorateDto) {
    await this.findOneGovernorate(id); // للتأكد من الوجود
    return this.prisma.governorate.update({ where: { id }, data: dto });
  }

  async removeGovernorate(id: number) {
    await this.findOneGovernorate(id);
    return this.prisma.governorate.delete({ where: { id } });
  }

  // ==========================
  // District (المنطقة) CRUD
  // ==========================
  createDistrict(dto: CreateDistrictDto) {
    return this.prisma.district.create({ data: dto });
  }

  findAllDistricts(governorateId?: number) {
    return this.prisma.district.findMany({
      where: governorateId ? { governorateId } : undefined,
      orderBy: { name: 'asc' },
      include: { villages: { select: { id: true, name: true } } }
    });
  }

  async findOneDistrict(id: number) {
    const dist = await this.prisma.district.findUnique({ where: { id } });
    if (!dist) throw new NotFoundException(`District with ID ${id} not found`);
    return dist;
  }

  async updateDistrict(id: number, dto: UpdateDistrictDto) {
    await this.findOneDistrict(id);
    return this.prisma.district.update({ where: { id }, data: dto });
  }

  async removeDistrict(id: number) {
    await this.findOneDistrict(id);
    return this.prisma.district.delete({ where: { id } });
  }

  // ==========================
  // Village (القرية/الحي) CRUD
  // ==========================
  createVillage(dto: CreateVillageDto) {
    return this.prisma.village.create({ data: dto });
  }

  findAllVillages(districtId?: number) {
    return this.prisma.village.findMany({
      where: districtId ? { districtId } : undefined,
      orderBy: { name: 'asc' },
    });
  }

  async findOneVillage(id: number) {
    const village = await this.prisma.village.findUnique({ where: { id } });
    if (!village) throw new NotFoundException(`Village with ID ${id} not found`);
    return village;
  }

  async updateVillage(id: number, dto: UpdateVillageDto) {
    await this.findOneVillage(id);
    return this.prisma.village.update({ where: { id }, data: dto });
  }

  async removeVillage(id: number) {
    await this.findOneVillage(id);
    return this.prisma.village.delete({ where: { id } });
  }
}