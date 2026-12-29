import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CodesService } from '../codes/codes.service.js';
import { startApp, type TestApp } from './harness.js';

let t: TestApp;
beforeAll(async () => { t = await startApp(); });
afterAll(async () => { await t.close(); });
beforeEach(async () => { await t.reset(); });

const PHONE = '900112233';
const FULL = '+992900112233';
const ask = (phone = PHONE, purpose = 'register') => t.request('POST', '/api/codes', { body: { purpose, phone, lang: 'tg' } });
const lastCode = () => t.sms.sent.at(-1)!.text.match(/\d{6}/)![0];
const wrongFor = (code: string) => (code === '000000' ? '111111' : '000000');
const check = (code: string) => t.app.get(CodesService).check(FULL, 'register', code);
const refusal = (code: string) => expect.objectContaining({ response: expect.objectContaining({ code }) });

describe('SMS codes', () => {
  it('[001-AC6] a 6-digit code is sent', async () => {
    const res = await ask('+992 90 011 22 33');
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ retryAfterSec: 60 });
    expect(t.sms.sent).toEqual([{ phone: FULL, text: expect.stringMatching(/^Farmoish: коди шумо \d{6}\./) }]);
    await check(lastCode());
  });

  it('[001-AC7] a short number gets P02 and no SMS', async () => {
    for (const phone of ['90011223', '9001122334', 'abcdefghi', '']) {
      const res = await ask(phone);
      expect(res.status, phone).toBe(400);
      expect(res.body).toEqual({ code: 'P02', field: 'phone' });
    }
    expect(t.sms.sent).toEqual([]);
  });

  it('[001-AC9] wrong and expired codes get P03', async () => {
    await ask();
    const code = lastCode();
    await expect(check(wrongFor(code))).rejects.toEqual(refusal('P03'));
    t.clock.advance(5 * 60_000 + 1000);
    await expect(check(code)).rejects.toEqual(refusal('P03'));
  });

  it('[001-AC9] a used code and a replaced code do not work', async () => {
    await ask();
    const first = lastCode();
    t.clock.advance(61_000);
    await ask();
    const second = lastCode();
    if (first !== second) await expect(check(first)).rejects.toEqual(refusal('P03'));
    await check(second);
    await expect(check(second)).rejects.toEqual(refusal('P03'));
  });

  it('[001-AC10] the fifth wrong try cancels the code', async () => {
    await ask();
    const code = lastCode();
    for (let i = 0; i < 4; i++) await expect(check(wrongFor(code))).rejects.toEqual(refusal('P03'));
    await expect(check(wrongFor(code))).rejects.toEqual(refusal('P04'));
    await expect(check(code)).rejects.toEqual(refusal('P03'));
  });

  it('[001-AC10] parallel guesses are all counted', async () => {
    await ask();
    const code = lastCode();
    await Promise.allSettled(Array.from({ length: 5 }, () => check(wrongFor(code))));
    await expect(check(code)).rejects.toEqual(refusal('P03'));
  });

  it('[001-AC11] the sixth request in 24 hours is refused, per purpose', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await ask()).status).toBe(201);
      t.clock.advance(61_000);
    }
    const sixth = await ask();
    expect(sixth.status).toBe(429);
    expect(sixth.body).toEqual({ code: 'P05' });
    expect(t.sms.sent).toHaveLength(5);
    expect((await ask(PHONE, 'reset')).status).toBe(201);
    t.clock.advance(24 * 3600_000);
    expect((await ask()).status).toBe(201);
  });

  it('[001-AC12] no new code within 60 seconds, also for parallel requests', async () => {
    await Promise.all([ask(), ask(), ask()]);
    expect(t.sms.sent).toHaveLength(1);
    t.clock.advance(20_000);
    expect((await ask()).body).toEqual({ retryAfterSec: 40 });
    expect(t.sms.sent).toHaveLength(1);
    t.clock.advance(40_000);
    await ask();
    expect(t.sms.sent).toHaveLength(2);
  });

  it('[001-AC13] a refused SMS gets P06 and is not counted', async () => {
    t.sms.refuse = true;
    const res = await ask();
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ code: 'P06' });
    // Pressed again at once: still no SMS went out, so the site must not open the code screen.
    const again = await ask();
    expect([again.status, again.body]).toEqual([502, { code: 'P06' }]);
    t.sms.refuse = false;
    for (let i = 0; i < 5; i++) {
      t.clock.advance(61_000);
      expect((await ask()).status).toBe(201);
    }
    expect(t.sms.sent).toHaveLength(5);
  });

  it('[001-AC6] only registration and reset codes can be asked for directly', async () => {
    const res = await ask(PHONE, 'admin_login');
    expect(res.status).toBe(400);
    expect(t.sms.sent).toEqual([]);
  });
});
