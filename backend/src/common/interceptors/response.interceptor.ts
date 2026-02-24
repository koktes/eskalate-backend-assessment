import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

type StandardResponse = {
  Success: boolean;
  Message: string;
  Object: unknown;
  Errors: string[] | null;
};

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<StandardResponse | unknown> {
    return next.handle().pipe(
      map((data: unknown) => {
        if (this.isAlreadyStandardResponse(data)) {
          return data;
        }

        return {
          Success: true,
          Message: 'Request successful',
          Object: data ?? null,
          Errors: null,
        };
      }),
    );
  }

  private isAlreadyStandardResponse(data: unknown): data is StandardResponse {
    if (!data || typeof data !== 'object') {
      return false;
    }

    return 'Success' in data && 'Message' in data && 'Errors' in data;
  }
}
