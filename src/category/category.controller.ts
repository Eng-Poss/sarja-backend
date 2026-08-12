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
//     @ApiOperation({
//         summary:'Create new category'
//     })
//     @ApiResponse({
//         status:201,
//         description:"Category created successfully",
//         schema:{
//         example:{
//         message:"Category created successfully",
//         data:{
//         category:{
//         id:"69ed4711-7194-4c58-a0db-97ce8159d309",
//         parentId:"21e3b52f-4bd8-493b-a73c-2b4c6815c79a",
//         name:"Toyota",
//         type:"car",
//         level:"sub",
//         createdAt:"2026-07-27T08:53:48.913Z"
//         }
//         }
//         }
//         }
//         })
    
// @ApiResponse({
//     status:400,
//     description:"Invalid category data",
//     schema:{
//     example:{
//     error:{
//     code:"VALIDATION_ERROR",
//     message:"Invalid category data",
//     statusCode:400
//     }
//     }
//     }
//     })
    
//     @ApiResponse({
//     status:404,
//     description:"Parent category not found",
//     schema:{
//     example:{
//     error:{
//     code:"CATEGORY_NOT_FOUND",
//     message:"Parent category does not exist",
//     statusCode:404
//     }
//     }
//     }
//     })
    
//     @ApiResponse({
//     status:409,
//     description:"Category already exists",
//     schema:{
//     example:{
//     error:{
//     code:"CATEGORY_ALREADY_EXISTS",
//     message:"Category with this name already exists",
//     statusCode:409
//     }
//     }
//     }
//     })
    @Post()
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    create(@Body() dto : CreateCategoryDto){
        return this.catService.createCategory(dto)
    }

    @Patch(':id')
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    // @ApiOperation({
    //     summary:'Update category name'
    // })
    
    // @ApiResponse({
    //     status:200,
    //     description:"Category updated successfully",
    //     schema:{
    //     example:{
    //     message:"Category updated successfully",
    //     data:{
    //     category:{
    //     id:"69ed4711-7194-4c58-a0db-97ce8159d309",
    //     name:"Toyota Updated"
    //     }
    //     }
    //     }
    //     }
    //     })
        
    //     @ApiResponse({
    //     status:400,
    //     description:"Invalid category data",
    //     schema:{
    //     example:{
    //     error:{
    //     code:"VALIDATION_ERROR",
    //     message:"Invalid category data",
    //     statusCode:400
    //     }
    //     }
    //     }
    //     })
        
    //     @ApiResponse({
    //     status:404,
    //     description:"Category not found",
    //     schema:{
    //     example:{
    //     error:{
    //     code:"CATEGORY_NOT_FOUND",
    //     message:"Category does not exist",
    //     statusCode:404
    //     }
    //     }
    //     }
    //     })
    update(
        @Param('id', ParseUUIDPipe) id: string, 
        @Body() dto : UpdateCategoryDto){
            return this.catService.updateCategory(id ,dto)
        }
    

    @Get()
    
    // @ApiOperation({
    //     summary:'Get all categories'
    // })
    // @ApiResponse({
    //     status: 200,
    //     description: "Categories retrieved successfully",
    //     schema: {
    //       example: {
    //         message: "Categories retrieved successfully",
    //         data: {
    //           categories: [
    //             {
    //               id: "d1018be3-4855-4c84-a86b-72e90e5f5b4c",
    //               parentId: null,
    //               name: "Real Estate",
    //               type: "real_estate",
    //               level: "main",
    //               createdAt: "2026-07-27T08:53:47.816Z",
    //               updatedAt: "2026-07-27T08:53:47.816Z"
    //             },
    //             {
    //               id: "8adc124c-5538-4616-8f4c-d367b1bc00af",
    //               parentId: "d1018be3-4855-4c84-a86b-72e90e5f5b4c",
    //               name: "Residential",
    //               type: "real_estate",
    //               level: "sub",
    //               createdAt: "2026-07-27T08:53:47.914Z",
    //               updatedAt: "2026-07-27T08:53:47.914Z"
    //             },
    //             {
    //               id: "c3acb59f-edcb-4473-b2e0-bd7de49bb4be",
    //               parentId: "8adc124c-5538-4616-8f4c-d367b1bc00af",
    //               name: "Apartment",
    //               type: "real_estate",
    //               level: "detail",
    //               createdAt: "2026-07-27T08:53:48.412Z",
    //               updatedAt: "2026-07-27T08:53:48.412Z"
    //             },
    //             {
    //               id: "21e3b52f-4bd8-493b-a73c-2b4c6815c79a",
    //               parentId: null,
    //               name: "Cars",
    //               type: "car",
    //               level: "main",
    //               createdAt: "2026-07-27T08:53:48.613Z",
    //               updatedAt: "2026-07-27T08:53:48.613Z"
    //             },
    //             {
    //               id: "ed281bae-9f7c-4f25-8ff7-10ed8b79fcb0",
    //               parentId: "21e3b52f-4bd8-493b-a73c-2b4c6815c79a",
    //               name: "Toyota",
    //               type: "car",
    //               level: "sub",
    //               createdAt: "2026-07-27T08:53:48.913Z",
    //               updatedAt: "2026-07-27T08:53:48.913Z"
    //             }
    //           ]
    //         }
    //       }
    //     }
    //   })
    getAll(){
        return this.catService.getAllCategories();
    }   
    @Get(':id')
    // @ApiOperation({
    //     summary:'Get category by id'
    // })
    
    // @ApiResponse({
    //     status:200,
    //     description:"Category retrieved successfully",
    //     schema:{
    //     example:{
    //     message:"Category retrieved successfully",
    //     data:{
    //     category:{
    //     id:"ed281bae-9f7c-4f25-8ff7-10ed8b79fcb0",
    //     parentId:"21e3b52f-4bd8-493b-a73c-2b4c6815c79a",
    //     name:"Toyota",
    //     type:"car",
    //     level:"sub"
    //     }
    //     }
    //     }
    //     }
    //     })
        
    //     @ApiResponse({
    //     status:404,
    //     description:"Category not found",
    //     schema:{
    //     example:{
    //     error:{
    //     code:"CATEGORY_NOT_FOUND",
    //     message:"Category does not exist",
    //     statusCode:404
    //     }
    //     }
    //     }
    //     })
    getById(
        @Param('id', ParseUUIDPipe) id: string
    ){
        return this.catService.getCategoryById(id);
    }

    @Delete(':id')
    @Roles(UserRole.admin)
    @UseGuards(RolesGuard)
    // @ApiOperation({
    //     summary:'Delete category'
    // })
    // @ApiResponse({
    //     status:200,
    //     description:"Category deleted successfully",
    //     schema:{
    //     example:{
    //     message:"Category deleted successfully",
    //     data:null
    //     }
    //     }
    //     })
        
    //     @ApiResponse({
    //     status:404,
    //     description:"Category not found",
    //     schema:{
    //     example:{
    //     error:{
    //     code:"CATEGORY_NOT_FOUND",
    //     message:"Category does not exist",
    //     statusCode:404
    //     }
    //     }
    //     }
    //     })
        
    //     @ApiResponse({
    //     status:409,
    //     description:"Category has children or is used by listings",
    //     schema:{
    //     example:{
    //     error:{
    //     code:"CATEGORY_IN_USE",
    //     message:"Category cannot be deleted because it has child categories or existing listings",
    //     statusCode:409
    //     }
    //     }
    //     }
    //     })
    delete(
        @Param('id', ParseUUIDPipe) id: string
    ){
        return this.catService.deleteCategory(id)
    }

}
