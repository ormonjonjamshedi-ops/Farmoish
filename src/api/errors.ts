import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { MessageKey } from '@farmoish/contracts';
import type { Response } from 'express';

export interface ErrorBody {
  code: MessageKey;
  field?: string;
  retryAfterSec?: number;
  reason?: 'none' | 'ended' | 'blocked';
  /** Values for the message's placeholders. */
  params?: Record<string, string>;
  /** The product that already has the code (П-29). */
  productId?: string;
}

/** Every refusal names a message from the spec's table; the site shows the text (plan D12). */
export class ApiError extends HttpException {
  constructor(status: number, code: MessageKey, extra: Omit<ErrorBody, 'code'> = {}) {
    super({ code, ...extra } satisfies ErrorBody, status);
  }
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  constructor(private readonly log: (line: string) => void) {}

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (error instanceof ApiError) return void response.status(error.getStatus()).json(error.getResponse());
    const status = error instanceof HttpException ? error.getStatus() : (error as { status?: number })?.status ?? 500;
    if (status === 404) return void response.status(403).json({ code: 'P26' } satisfies ErrorBody);
    // The message of an unexpected error can quote what the user sent, so only its kind is logged.
    if (status >= 500) this.log(`error ${(error as Error)?.name ?? 'unknown'} ${(error as { code?: string })?.code ?? ''}`);
    response.status(status).json({ code: 'P28' } satisfies ErrorBody);
  }
}
