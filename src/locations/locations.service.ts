import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateGovernorateDto,
  UpdateGovernorateDto,
  CreateDistrictDto,
  UpdateDistrictDto,
  CreateVillageDto,
  UpdateVillageDto,
} from './create-location.dto';
import {
  GetGovernoratesQueryDto,
  GetLocationsQueryDto,
} from './get-locations-query.dto';

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  private buildPaginationMeta(total: number, page: number, limit: number) {
    return {
      total,
      page,
      limit,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
    };
  }

  private async paginateLocationQuery<T>(
    query: GetLocationsQueryDto,
    fetchFn: (pagination?: { skip: number; take: number }) => Promise<T[]>,
    countFn: () => Promise<number>,
  ) {
    const returnAll = query.all === 'true';
    const page = Number(query.page) || 1;
    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);

    const [items, total] = await Promise.all([
      fetchFn(returnAll ? undefined : { skip: (page - 1) * limit, take: limit }),
      countFn(),
    ]);

    const pagination = returnAll
      ? this.buildPaginationMeta(total, 1, total || limit)
      : this.buildPaginationMeta(total, page, limit);

    return { items, pagination };
  }

  // ==========================
  // Governorate (المحافظة) CRUD
  // ==========================
  createGovernorate(dto: CreateGovernorateDto) {
    return this.prisma.governorate.create({ data: dto });
  }

  findAllGovernorates(query: GetGovernoratesQueryDto = {}) {
    const includeDistricts = query.includeDistricts === 'true';
    const where = query.search
      ? { name: { contains: query.search, mode: 'insensitive' as const } }
      : undefined;

    return this.prisma.governorate.findMany({
      where,
      orderBy: { name: 'asc' },
      ...(includeDistricts && {
        include: {
          districts: {
            select: { id: true, name: true },
            orderBy: { name: 'asc' },
          },
        },
      }),
    });
  }

  async findOneGovernorate(id: number) {
    const gov = await this.prisma.governorate.findUnique({ where: { id } });
    if (!gov) throw new NotFoundException(`Governorate with ID ${id} not found`);
    return gov;
  }

  async updateGovernorate(id: number, dto: UpdateGovernorateDto) {
    await this.findOneGovernorate(id);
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

  async findAllDistricts(
    governorateId?: number,
    query: GetLocationsQueryDto = {},
  ) {
    const where = {
      ...(governorateId !== undefined && { governorateId }),
      ...(query.search && {
        name: { contains: query.search, mode: 'insensitive' as const },
      }),
    };

    const { items: districts, pagination } = await this.paginateLocationQuery(
      query,
      (p) =>
        this.prisma.district.findMany({
          where,
          orderBy: { name: 'asc' },
          ...p,
        }),
      () => this.prisma.district.count({ where }),
    );

    return { data: { districts, pagination } };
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

  async findAllVillages(
    districtId?: number,
    query: GetLocationsQueryDto = {},
  ) {
    const where = {
      ...(districtId !== undefined && { districtId }),
      ...(query.search && {
        name: { contains: query.search, mode: 'insensitive' as const },
      }),
    };

    const { items: villages, pagination } = await this.paginateLocationQuery(
      query,
      (p) =>
        this.prisma.village.findMany({
          where,
          orderBy: { name: 'asc' },
          ...p,
        }),
      () => this.prisma.village.count({ where }),
    );

    return { data: { villages, pagination } };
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
