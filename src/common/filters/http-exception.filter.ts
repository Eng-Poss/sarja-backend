import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        // const request = ctx.getRequest();

        const statusCode = exception.getStatus();
        const errorResponse = exception.getResponse();
        console.log(errorResponse);
    

        let message: string;
        let code: string = 'UNKNOWN_ERROR';

        if (typeof errorResponse === 'string') {
            message = errorResponse;
        } else if (typeof errorResponse === 'object' && errorResponse !== null) {
            const responseObject = errorResponse as {
                message?: string | string[];
                code?: string;
            }

        if (Array.isArray(responseObject.message)) {
            message = responseObject.message.join(', ');
        } else{
            message = responseObject.message ?? 'Something went wrong';
        }

        code = 
        responseObject.code ??
        (statusCode === 400 ? 'VALIDATION_ERROR' : 'UNKNOWN_ERROR');

        response.status(statusCode).json({
            error: {
                code,
                message,
                statusCode,
            }        
    })


}
}
}
