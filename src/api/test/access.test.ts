import { Controller, Get, Post } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Admin, Firm, Public, Shop, SignedIn } from '../access/decorators.js';
import { listRoutes, startApp, type TestApp } from './harness.js';

@Controller('probe')
class ProbeController {
  @Get('open') @Public() open() { return { ok: true }; }
  @Get('own') @SignedIn() own() { return { ok: true }; }
  @Get('admin') @Admin() admin() { return { ok: true }; }
  @Get('firm') @Firm() firm() { return { ok: true }; }
  @Get('shop') @Shop() shop() { return { ok: true }; }
  @Post('change') @SignedIn() change() { return { ok: true }; }
  @Get('unmarked') unmarked() { return { ok: true }; }
  @Get('boom') @Public() boom() { throw new Error('secret detail'); }
}

let t: TestApp;
beforeAll(async () => { t = await startApp({ controllers: [ProbeController] }); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

describe('closed by default', () => {
  it('[001-AC58] a route without a mark refuses a visitor', async () => {
    const res = await t.request('GET', '/api/probe/unmarked');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: 'P26', reason: 'none' });
  });

  it('[001-AC58] [004-AC62] every non-public route refuses a visitor and a wrong role', async () => {
    const others = [await t.signIn({ role: 'shop' }), await t.signIn({ role: 'firm' })];
    const routes = listRoutes(t.app).filter((route) => !route.isPublic);
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) {
      const path = route.path.replace(/:\w+/g, '00000000-0000-0000-0000-000000000000');
      expect((await t.request(route.method, path)).status, `${route.method} ${path}`).toBe(401);
      for (const other of route.adminOnly ? others : []) {
        const res = await t.request(route.method, path, { cookie: other.cookie });
        expect(res.status, `${route.method} ${path}`).toBe(403);
        expect(res.body).toEqual({ code: 'P26' });
      }
    }
  });

  it('[002-AC34] a firm route refuses a visitor, a shop and the admin', async () => {
    const [firm, shop, admin] = [await t.signIn({ role: 'firm' }), await t.signIn({ role: 'shop' }), await t.signIn({ role: 'admin' })];
    expect(listRoutes(t.app).find((route) => route.path === '/api/probe/firm')?.firmOnly).toBe(true);
    for (const route of listRoutes(t.app).filter((r) => r.firmOnly)) {
      const path = route.path.replace(/:\w+/g, '00000000-0000-0000-0000-000000000000');
      expect((await t.request(route.method, path)).status, `${route.method} ${path}`).toBe(401);
      for (const other of [shop, admin]) {
        const res = await t.request(route.method, path, { cookie: other.cookie });
        expect(res.status, `${route.method} ${path}`).toBe(403);
        expect(res.body).toEqual({ code: 'P26' });
      }
    }
    expect((await t.request('GET', '/api/probe/firm', { cookie: firm.cookie })).status).toBe(200);
  });

  it('[003-AC32] a shop route refuses a visitor, a firm and the admin', async () => {
    const [shop, firm, admin] = [await t.signIn({ role: 'shop' }), await t.signIn({ role: 'firm' }), await t.signIn({ role: 'admin' })];
    expect(listRoutes(t.app).find((route) => route.path === '/api/probe/shop')?.shopOnly).toBe(true);
    for (const route of listRoutes(t.app).filter((r) => r.shopOnly)) {
      const path = route.path.replace(/:\w+/g, '00000000-0000-0000-0000-000000000000');
      expect((await t.request(route.method, path)).status, route.method + ' ' + path).toBe(401);
      for (const other of [firm, admin]) {
        const res = await t.request(route.method, path, { cookie: other.cookie });
        expect(res.status, route.method + ' ' + path).toBe(403);
        expect(res.body).toEqual({ code: 'P26' });
      }
    }
    expect((await t.request('GET', '/api/probe/shop', { cookie: shop.cookie })).status).toBe(200);
  });

  it('[001-AC58] a session opens its own routes, an ended one does not', async () => {
    const shop = await t.signIn({ role: 'shop' });
    expect((await t.request('GET', '/api/probe/own', { cookie: shop.cookie })).status).toBe(200);
    const bearer = { authorization: `Bearer ${shop.token}` };
    expect((await t.request('GET', '/api/probe/own', { headers: bearer })).status).toBe(200);
    t.clock.advance(31 * 24 * 3600_000);
    const res = await t.request('GET', '/api/probe/own', { cookie: shop.cookie });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: 'P26', reason: 'ended' });
  });

  it('[001-AC58] a temporary password opens nothing else', async () => {
    const shop = await t.signIn({ role: 'shop', temporaryPassword: true });
    expect((await t.request('GET', '/api/probe/own', { cookie: shop.cookie })).status).toBe(403);
  });

  it('[001-AC58] another site cannot change data with the cookie', async () => {
    const shop = await t.signIn({ role: 'shop' });
    const post = (origin?: string) =>
      t.request('POST', '/api/probe/change', { cookie: shop.cookie, headers: origin ? { origin } : { origin: '' } });
    expect((await post('https://evil.example')).status).toBe(403);
    expect((await post()).status).toBe(403);
    expect((await post(t.publicUrl)).status).toBe(201);
  });

  it('[001-AC58] failures say P28 and logs carry no body or detail of the request', async () => {
    const res = await t.request('GET', '/api/probe/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 'P28' });
    await t.request('POST', '/api/probe/change', { body: { password: 'hunter2-secret' } });
    expect(t.logs.join('\n')).not.toContain('hunter2-secret');
    expect(t.logs.join('\n')).toContain('POST /api/probe/change 401');
  });
});
