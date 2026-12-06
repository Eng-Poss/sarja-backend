import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { ErrorCode } from '../errors/error-codes.enum';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCode.DATABASE_ERROR;
    let message = 'Database operation failed';

    switch (exception.code) {
      case 'P2002':
        statusCode = HttpStatus.CONFLICT;
        code = ErrorCode.RESOURCE_ALREADY_EXISTS;
        message = 'A record with this value already exists';
        break;
      case 'P2025':
        statusCode = HttpStatus.NOT_FOUND;
        code = ErrorCode.RESOURCE_NOT_FOUND;
        message = 'The requested resource was not found';
        break;
      case 'P2003':
        statusCode = HttpStatus.BAD_REQUEST;
        code = ErrorCode.INVALID_REFERENCE;
        message = 'Invalid relation reference';
        break;
    }

    response.status(statusCode).json({
      error: {
        code,
        message,
        statusCode,
      },
    });
  }
}