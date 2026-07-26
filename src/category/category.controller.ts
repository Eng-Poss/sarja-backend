import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { Roles } from "src/auth/decorators/roles.decorator";
import { RolesGuard } from "src/auth/guards/ roles.guard";
import { JwtAuthGuard } from "src/auth/guards/jwt-auth.guard";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { CategoryService } from "./category.service";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { ApiOperation, ApiResponse } from "@nestjs/swagger";

@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoryController {


    constructor(
        private readonly  catService : CategoryService 
    ){}
    @ApiOperation({
        summary:'Create new category'
    })
    
    @ApiResponse({
        status:201,
        description:'Category created successfully'
    })
    
    @ApiResponse({
        status:409,
        description:'Category already exists'
    })
    
    @ApiResponse({
        status:404,
        description:'Parent category not found'
    })
    @Post()
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    create(@Body() dto : CreateCategoryDto){
        return this.catService.createCategory(dto)
    }

    @Patch(':id')
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    @ApiOperation({
        summary:'Update category name'
    })
    
    @ApiResponse({
        status:200,
        description:'Category updated successfully'
    })
    
    @ApiResponse({
        status:404,
        description:'Category not found'
    })
    update(
        @Param('id', ParseUUIDPipe) id: string, 
        @Body() dto : UpdateCategoryDto){
            return this.catService.updateCategory(id ,dto)
        }
    

    @Get()
    
    @ApiOperation({
        summary:'Get all categories'
    })
    
    @ApiResponse({
        status:200,
        description:'Categories retrieved successfully'
    })
    getAll(){
        return this.catService.getAllCategories();
    }   
    @Get(':id')
    @ApiOperation({
        summary:'Get category by id'
    })
    
    @ApiResponse({
        status:200,
        description:'Category retrieved successfully'
    })
    
    @ApiResponse({
        status:404,
        description:'Category not found'
    })
    getById(
        @Param('id', ParseUUIDPipe) id: string
    ){
        return this.catService.getCategoryById(id);
    }

    @Delete(':id')
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    @ApiOperation({
        summary:'Delete category'
    })
    
    @ApiResponse({
        status:200,
        description:'Category deleted successfully'
    })
    
    @ApiResponse({
        status:409,
        description:'Category is in use or has children'
    })
    delete(
        @Param('id', ParseUUIDPipe) id: string
    ){
        return this.catService.deleteCategory(id)
    }
}
