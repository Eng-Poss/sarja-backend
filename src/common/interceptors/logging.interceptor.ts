    // src/common/interceptors/logging.interceptor.ts
    import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
    import { Observable } from 'rxjs';
    import { tap } from 'rxjs/operators';

    @Injectable()
    export class LoggingInterceptor implements NestInterceptor {
    private readonly logger = new Logger('HTTP');

    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();
        const method = request.method;
        const url = request.url;
        const ip = request.headers['x-forwarded-for'] || request.socket.remoteAddress;

        const now = Date.now();

        return next.handle().pipe(
        tap({
            next: () => {
            const response = context.switchToHttp().getResponse();
            const statusCode = response.statusCode;
            const responseTime = Date.now() - now;

            this.logger.log(
                `${method} ${url} | Status: ${statusCode} | Time: ${responseTime}ms | IP: ${ip}`,
            );
            },
            error: (error) => {
            const responseTime = Date.now() - now;
            const statusCode = error.status || 500;
            this.logger.error(
                `${method} ${url} | Status: ${statusCode} | Time: ${responseTime}ms | IP: ${ip} | Error: ${error.message}`,
            );
            },
        }),
        );
    }
    }