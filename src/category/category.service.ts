import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category, CategoryLevel, CategoryType } from '@prisma/client';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

type CategoryTreeNode = Category & { children: CategoryTreeNode[] };

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async createCategory(dto: CreateCategoryDto) {
    let level: CategoryLevel;
    let type: CategoryType;

    if (!dto.parentId) {
      level = CategoryLevel.main;
      type = dto.type;
    } else {
      const parent = await this.prisma.category.findUnique({
        where: { id: dto.parentId },
      });

      if (!parent) {
        throw new NotFoundException({
          code: ErrorCode.CATEGORY_NOT_FOUND,
          message: 'category not found',
        });
      }

      switch (parent.level) {
        case CategoryLevel.main:
          level = CategoryLevel.sub;
          type = parent.type;
          break;

        case CategoryLevel.sub:
          level = CategoryLevel.detail;
          type = parent.type;
          break;

        case CategoryLevel.detail:
          throw new BadRequestException({
            code: ErrorCode.CATEGORY_DEPTH_LIMIT_EXCEEDED,
            message: 'Maximum category depth reached',
          });
      }
    }

    const existingCategory = await this.prisma.category.findFirst({
      where: {
        parentId: dto.parentId ?? null,
        name: dto.name,
      },
    });
    if (existingCategory) {
      throw new ConflictException({
        code: ErrorCode.CATEGORY_ALREADY_EXISTS,
        message: 'Category already exists under the selected parent',
      });
    }

    const category = await this.prisma.category.create({
      data: {
        parentId: dto.parentId,
        name: dto.name,
        level,
        type,
      },
    });
    return {
      message: 'Category created successfully',
      data: { category },
    };
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });
    if (!category) {
      throw new NotFoundException({
        code: ErrorCode.CATEGORY_NOT_FOUND,
        message: 'category not found',
      });
    }
    const existingCategory = await this.prisma.category.findFirst({
      where: {
        parentId: category.parentId,
        name: dto.name,
        NOT: { id },
      },
    });
    if (existingCategory) {
      throw new ConflictException({
        code: ErrorCode.CATEGORY_ALREADY_EXISTS,
        message: 'already have name category',
      });
    }
    const update = await this.prisma.category.update({
      where: { id },
      data: { name: dto.name },
    });
    return {
      message: 'Category updated successfully',
      data: { category: update },
    };
  }

  async getAllCategories() {
    const categories = await this.prisma.category.findMany({
      orderBy: [{ type: 'asc' }, { level: 'asc' }, { name: 'asc' }],
    });

    const buildTree = (parentId: string | null): CategoryTreeNode[] => {
      return categories
        .filter((cat) => cat.parentId === parentId)
        .map((cat) => ({
          ...cat,
          children: buildTree(cat.id),
        }));
    };

    const hierarchicalTree = buildTree(null);

    return {
      message: 'Categories retrieved successfully in hierarchical tree format',
      data: { categories: hierarchicalTree },
    };
  }

  async getCategoryById(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });
    if (!category) {
      throw new NotFoundException({
        code: ErrorCode.CATEGORY_NOT_FOUND,
        message: 'Category not found',
      });
    }
    return {
      message: 'Category retrieved successfully',
      data: { category },
    };
  }

  async deleteCategory(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            children: true,
            listings: true,
            realEstateDetails: true,
          },
        },
      },
    });
    if (!category) {
      throw new NotFoundException({
        code: ErrorCode.CATEGORY_NOT_FOUND,
        message: 'Category not found',
      });
    }
    if (category._count.children > 0) {
      throw new ConflictException({
        code: ErrorCode.CATEGORY_HAS_CHILDREN,
        message: 'Cannot delete category with child categories',
      });
    }
    if (category._count.listings > 0) {
      throw new ConflictException({
        code: ErrorCode.CATEGORY_IN_USE,
        message: 'Category is used by listings',
      });
    }
    if (category._count.realEstateDetails > 0) {
      throw new ConflictException({
        code: ErrorCode.CATEGORY_IN_USE,
        message: 'Category is used by real estate details',
      });
    }
    await this.prisma.category.delete({
      where: { id },
    });
    return {
      message: 'Category deleted successfully',
    };
  }
}
