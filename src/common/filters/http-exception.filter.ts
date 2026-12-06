import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { ErrorCode } from '../errors/error-codes.enum';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const statusCode = exception.getStatus();
    const errorResponse = exception.getResponse();

    let message = 'Something went wrong';
    let code = this.defaultCodeForStatus(statusCode);

    if (typeof errorResponse === 'string') {
      message = errorResponse;
    } else if (typeof errorResponse === 'object' && errorResponse !== null) {
      const responseObject = errorResponse as {
        message?: string | string[];
        code?: string;
      };

      if (Array.isArray(responseObject.message)) {
        message = responseObject.message.join(', ');
      } else if (responseObject.message) {
        message = responseObject.message;
      }

      if (responseObject.code) {
        code = responseObject.code;
      }
    }

    response.status(statusCode).json({
      error: {
        code,
        message,
        statusCode,
      },
    });
  }

  private defaultCodeForStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.INSUFFICIENT_PERMISSIONS;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.RESOURCE_NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.RESOURCE_ALREADY_EXISTS;
      default:
        return 'HTTP_ERROR';
    }
  }
}