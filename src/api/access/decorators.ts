import { applyDecorators, createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Role } from '../db/schema.js';

export const ACCESS = 'access';
export const ALLOW_TEMPORARY = 'allow-temporary-password';
export const ALLOW_BLOCKED = 'allow-blocked';
/** A route with no mark needs a session, the same as @SignedIn (plan D11). */
export type Access = 'public' | 'signed-in' | 'admin' | 'firm' | 'shop';

export const Public = () => SetMetadata(ACCESS, 'public' satisfies Access);
export const SignedIn = () => SetMetadata(ACCESS, 'signed-in' satisfies Access);
export const Admin = () => SetMetadata(ACCESS, 'admin' satisfies Access);
/** Only a firm: not a shop and not the admin. */
export const Firm = () => SetMetadata(ACCESS, 'firm' satisfies Access);
/** Only a shop: not a firm and not the admin. */
export const Shop = () => SetMetadata(ACCESS, 'shop' satisfies Access);
/** Also open to someone who still has the password from the SMS. */
export const AllowTemporaryPassword = () => applyDecorators(SetMetadata(ALLOW_TEMPORARY, true));

/** Also open to a blocked firm or shop; every other route is closed to it (ADR-0011). */
export const AllowBlocked = () => applyDecorators(SetMetadata(ALLOW_BLOCKED, true));

export interface CurrentSession {
  tokenHash: string;
  accountId: string;
  role: Role;
  phone: string;
  passwordIsTemporary: boolean;
  blocked: boolean;
}

export const Session = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().session as CurrentSession,
);
