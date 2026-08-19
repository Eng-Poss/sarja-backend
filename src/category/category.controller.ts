import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { Roles } from "src/auth/decorators/roles.decorator";
import { JwtAuthGuard } from "src/auth/guards/jwt-auth.guard";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { CategoryService } from "./category.service";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { RolesGuard } from "src/auth/guards/ roles.guard";

@ApiTags('Categories') 
@Controller('categories')
@UseGuards(JwtAuthGuard) 
export class CategoryController {

    constructor(
        private readonly catService: CategoryService 
    ) {}

    @Post()
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    create(@Body() dto: CreateCategoryDto) {
        return this.catService.createCategory(dto);
    }

    @Patch(':id')
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    update(
        @Param('id', ParseUUIDPipe) id: string, 
        @Body() dto: UpdateCategoryDto
    ) {
        return this.catService.updateCategory(id, dto);
    }

    @Get()
    @UseGuards() 
    getAll() {
        return this.catService.getAllCategories();
    }   
    
    @Get(':id')
    getById(@Param('id', ParseUUIDPipe) id: string) {
        return this.catService.getCategoryById(id);
    }

    @Delete(':id')
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    delete(@Param('id', ParseUUIDPipe) id: string) {
        return this.catService.deleteCategory(id);
    }
}