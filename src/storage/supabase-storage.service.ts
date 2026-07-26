import { Injectable } from "@nestjs/common";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import { extname } from "path";

@Injectable()
export class SupabaseStorageService {


private supabase;


constructor(){

    console.log(
    "SUPABASE URL:",
    process.env.SUPABASE_URL
    );
    
    console.log(
    "SUPABASE KEY:",
    process.env.SUPABASE_KEY ? "FOUND" : "MISSING"
    );
    
    this.supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_KEY!,
    );
    
    }



async uploadImage(
    file: Express.Multer.File,
){

    const filename =
        `${randomUUID()}${extname(file.originalname)}`;


    const {error}= await this.supabase.storage
        .from(process.env.SUPABASE_BUCKET!)
        .upload(
            filename,
            file.buffer,
            {
                contentType:file.mimetype,
            }
        );


    if(error){
        throw error;
    }



    const {data}= this.supabase.storage
        .from(process.env.SUPABASE_BUCKET!)
        .getPublicUrl(filename);



    return data.publicUrl;

}


async deleteImage(imageUrl: string) {

    const filename = imageUrl.split('/').pop();

    if (!filename) return;

    const { error } = await this.supabase.storage
        .from(process.env.SUPABASE_BUCKET!)
        .remove([
            filename,
        ]);


    if (error) {
        throw error;
    }
}
}