import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  HttpException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { getClientIp } from '../utils/request.util';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const method = request.method;
    const url = request.url;
    const ip = getClientIp(request);

    const now = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const response = http.getResponse<Response>();
          const statusCode = response.statusCode;
          const responseTime = Date.now() - now;

          this.logger.log(
            `${method} ${url} | Status: ${statusCode} | Time: ${responseTime}ms | IP: ${ip}`,
          );
        },
        error: (error: unknown) => {
          const responseTime = Date.now() - now;
          const statusCode =
            error instanceof HttpException ? error.getStatus() : 500;
          const message =
            error instanceof Error ? error.message : 'Unknown error';
          this.logger.error(
            `${method} ${url} | Status: ${statusCode} | Time: ${responseTime}ms | IP: ${ip} | Error: ${message}`,
          );
        },
      }),
    );
  }
}
