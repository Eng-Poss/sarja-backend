import { Module } from "@nestjs/common";
import { ImagesController } from "./images.controller";
import { ImagesService } from "./images.service";
import { SupabaseStorageService } from "src/storage/supabase-storage.service";



@Module({
    controllers:[ImagesController],
    providers:[ImagesService, SupabaseStorageService]
})
export class ImagesModule{

}