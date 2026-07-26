import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { error } from "console";


@Catch(Prisma.PrismaClientUnknownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter{

    catch(
        exception: Prisma.PrismaClientKnownRequestError,
        host: ArgumentsHost) {
            
            const ctx = host.switchToHttp();

            const response = ctx.getResponse();

            let statusCode = 500;

            let code = 'DATABASE_ERROR';

            let message = 'Something went wrong';


            switch(exception.code){

                case 'P2002' : 
                    statusCode = 409;
                    code = 'RESOURCE_ALREADY_EXISTS';
                    message = 'A record with this value already exists';
                break;
                
                
                case 'P2025':
                    statusCode = 404;
                    code = 'RESOURCE_NOT_FOUND';
                    message = 'The requested resource was not found';
                break;


                case 'P2003':
                    statusCode = 400;
                    code = 'INVALID_REFERENCE';
                    message = 'Invalid relation reference';
                    break;
            }
            response.status(statusCode).json({
                error : {
                    code,
                    message,
                    statusCode
                }
            });
            
    }   
}