import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      if (typeof payload === 'string') {
        response.status(status).json({
          Success: false,
          Message: payload,
          Object: null,
          Errors: [payload],
        });
        return;
      }

      if (payload && typeof payload === 'object') {
        const errorObject = payload as {
          message?: string | string[];
          error?: string;
        };
        const messageText =
          typeof errorObject.message === 'string'
            ? errorObject.message
            : errorObject.error ?? 'Request failed';
        const errors = Array.isArray(errorObject.message)
          ? errorObject.message
          : [messageText];

        response.status(status).json({
          Success: false,
          Message: messageText,
          Object: null,
          Errors: errors,
        });
        return;
      }
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      Success: false,
      Message: 'Internal server error',
      Object: null,
      Errors: ['Internal server error'],
    });
  }
}
