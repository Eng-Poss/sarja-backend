    import { IsString, Length } from 'class-validator';

    export class VerifyResetCodeDto {
    @IsString()
    phone: string;

    @IsString()
    @Length(6, 6)
    code: string;
    }