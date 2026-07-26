import { ApiProperty } from "@nestjs/swagger";
import { IsString,MinLength }  from "class-validator";

export class ChangePasswordDto {
    @ApiProperty({
        example:'OldPassword@2026',
    })
    @IsString()
    currentPassword: string;

    @ApiProperty({
        example:'NewPassword@2026',
        description:'New password minimum 8 characters'
    })
    @IsString()
    @MinLength(8)
    newPassword: string;
}
