import type { NextFunction, Request, Response } from 'express';
import { readCookie } from './token.js';

const COOKIES = ['sid', 'register_ticket', 'login_ticket', 'reset_ticket'];

/** A browser sends cookies on requests other sites start, so a change with a cookie must come from our own site. */
export function originCheck(publicUrl: string) {
  return (request: Request, response: Response, next: NextFunction) => {
    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    const origin = request.headers.origin;
    const hasCookie = COOKIES.some((name) => readCookie(request.headers.cookie, name) !== undefined);
    if (!safe && (origin ? origin !== publicUrl : hasCookie)) return void response.status(403).json({ code: 'P26' });
    next();
  };
}

/** Method, path and status only: never bodies, cookies or query strings. */
export function requestLog(log: (line: string) => void) {
  return (request: Request, response: Response, next: NextFunction) => {
    const started = Date.now();
    const path = request.originalUrl.split('?')[0];
    response.on('finish', () => log(`${request.method} ${path} ${response.statusCode} ${Date.now() - started}ms`));
    next();
  };
}
