import { RequestMethod, type INestApplication } from '@nestjs/common';
import { DiscoveryService, MetadataScanner } from '@nestjs/core';
import { ACCESS, ALLOW_BLOCKED, type Access } from '../access/decorators.js';

export interface Route { method: string; path: string; isPublic: boolean; adminOnly: boolean; firmOnly: boolean; shopOnly: boolean; allowsBlocked: boolean }

/** Every route the application has registered, with the access mark the guard reads. */
export function listRoutes(app: INestApplication): Route[] {
  const scanner = new MetadataScanner();
  const routes: Route[] = [];
  for (const wrapper of app.get(DiscoveryService).getControllers()) {
    const { instance, metatype } = wrapper;
    if (!instance || !metatype) continue;
    const prototype = Object.getPrototypeOf(instance);
    const base = String(Reflect.getMetadata('path', metatype) ?? '');
    for (const name of scanner.getAllMethodNames(prototype)) {
      const handler = prototype[name];
      const verb = Reflect.getMetadata('method', handler) as RequestMethod | undefined;
      if (verb === undefined) continue;
      const access = (Reflect.getMetadata(ACCESS, handler) ?? Reflect.getMetadata(ACCESS, metatype)) as Access | undefined;
      const path = ['api', base, String(Reflect.getMetadata('path', handler) ?? '')].join('/').replace(/\/+/g, '/').replace(/\/$/, '');
      routes.push({ method: RequestMethod[verb]!, path: `/${path}`, isPublic: access === 'public', adminOnly: access === 'admin', firmOnly: access === 'firm', shopOnly: access === 'shop', allowsBlocked: Boolean(Reflect.getMetadata(ALLOW_BLOCKED, handler) ?? Reflect.getMetadata(ALLOW_BLOCKED, metatype)) });
    }
  }
  return routes;
}
