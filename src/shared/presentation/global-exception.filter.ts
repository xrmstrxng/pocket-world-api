import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import {
  CodedError,
  CountrySyncAlreadyRunningError,
  InvalidCredentialsError,
  ResourceNotFoundError,
  UserEmailAlreadyExistsError,
} from '../domain/errors';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<{ url: string }>();

    if (error instanceof HttpException) {
      const body = error.getResponse();
      response
        .status(error.getStatus())
        .json(
          typeof body === 'string'
            ? { statusCode: error.getStatus(), message: body, path: request.url }
            : { ...body, path: request.url },
        );
      return;
    }

    const status =
      error instanceof UserEmailAlreadyExistsError
        ? HttpStatus.CONFLICT
        : error instanceof CountrySyncAlreadyRunningError
          ? HttpStatus.CONFLICT
          : error instanceof ResourceNotFoundError
            ? HttpStatus.NOT_FOUND
            : error instanceof InvalidCredentialsError
              ? HttpStatus.UNAUTHORIZED
              : error instanceof CodedError
                ? HttpStatus.BAD_REQUEST
                : HttpStatus.INTERNAL_SERVER_ERROR;
    const code = error instanceof CodedError ? error.code : 'INTERNAL_SERVER_ERROR';
    const message = error instanceof CodedError ? error.message : 'Erro interno inesperado';
    response.status(status).json({ statusCode: status, code, message, path: request.url });
  }
}
