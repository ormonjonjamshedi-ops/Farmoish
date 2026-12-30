import { describe, expect, it } from 'vitest';
import { checkProduct, cleanCode, dushanbeDay, LIMITS, parsePrice, showPrice, type ProductForm } from './product.js';

const TODAY = '2027-01-10';
const form = (change: Partial<ProductForm> = {}): ProductForm => ({
  photo: true, name: 'Равған 5 л', description: '', code: '', boxPrice: '', piecesPerBox: '', piecePrice: '12,50', discountPrice: '', discountUntil: '', ...change,
});
const box = (change: Partial<ProductForm> = {}) => form({ boxPrice: '100', piecesPerBox: '6', piecePrice: '', ...change });
const errors = (f: ProductForm) => { const r = checkProduct(f, TODAY); return r.ok ? {} : r.errors; };
const value = (f: ProductForm) => { const r = checkProduct(f, TODAY); if (!r.ok) throw new Error(JSON.stringify(r.errors)); return r.value; };

describe('product form', () => {
  it('[002-AC10] without a photo or a name nothing is accepted', () => {
    expect(errors(form({ photo: false, name: '   ' }))).toEqual({ photo: { code: 'P10' }, name: { code: 'P10' } });
  });

  it('[002-AC12] both prices empty get P32', () => {
    expect(errors(form({ piecePrice: ' ' }))).toEqual({ boxPrice: { code: 'P32' } });
    expect(value(form())).toMatchObject({ piecePrice: 1250, boxPrice: null, piecesPerBox: null, code: null, discount: null });
    expect(value(box())).toMatchObject({ boxPrice: 10000, piecesPerBox: 6, piecePrice: null });
  });

  it('[002-AC13] limits and wrong prices get P33', () => {
    for (const bad of ['abc', '0', '0,00', '-1', '1,234', '1000000', '1e3', '1,2,3', ',5']) {
      expect(errors(form({ piecePrice: bad })), bad).toEqual({ piecePrice: { code: 'P33' } });
    }
    expect(parsePrice('0,01')).toBe(1);
    expect(parsePrice('999 999,99')).toBe(99_999_999);
    expect(errors(box({ discountPrice: 'x', discountUntil: TODAY }))).toEqual({ discountPrice: { code: 'P33' } });
  });

  it('[002-AC36] a comma and a dot give one price', () => {
    expect(parsePrice('12,50')).toBe(1250);
    expect(parsePrice('12.50')).toBe(1250);
    expect(parsePrice('12,5')).toBe(1250);
    expect(parsePrice(' 1 250,50 ')).toBe(125050);
    expect(showPrice(125050)).toBe('1 250,50');
    expect(showPrice(1)).toBe('0,01');
    expect(showPrice(99_999_999)).toBe('999 999,99');
  });

  it('[002-AC14] a box price needs a whole number of pieces', () => {
    for (const bad of ['', '0', '10001', '1,5', 'six']) expect(errors(box({ piecesPerBox: bad })), bad).toEqual({ piecesPerBox: { code: 'P34' } });
    expect(value(box({ piecesPerBox: '10000' })).piecesPerBox).toBe(LIMITS.pieces);
    // Without a box price the number is not asked for and not kept.
    expect(value(form({ piecesPerBox: '6' })).piecesPerBox).toBeNull();
  });

  it('[002-AC16] too long name, description and code get P38 with their limit', () => {
    const long = (n: number) => 'ҷ'.repeat(n);
    expect(errors(form({ name: long(101), description: long(1001), code: long(201) }))).toEqual({
      name: { code: 'P38', params: { max: '100' } }, description: { code: 'P38', params: { max: '1000' } }, code: { code: 'P38', params: { max: '200' } },
    });
    expect(errors(form({ name: long(100), description: long(1000), code: long(200) }))).toEqual({});
    // A line break sent by a browser counts as one sign.
    expect(value(form({ description: `${long(499)}\r\n${long(500)}` })).description).toHaveLength(1000);
    expect(cleanCode('  4600\r\n123\u0000 ')).toBe('4600123');
    expect(value(form({ code: ' AB-1 ' })).code).toBe('AB-1');
  });

  it('[002-AC21] the discount must be lower than the box price', () => {
    for (const price of ['100', '101']) expect(errors(box({ discountPrice: price, discountUntil: TODAY }))).toEqual({ discountPrice: { code: 'P35' } });
    expect(value(box({ discountPrice: '99,99', discountUntil: TODAY })).discount).toEqual({ price: 9999, until: TODAY });
  });

  it('[002-AC22] a discount needs a last day, today or later', () => {
    for (const day of ['', '2027-01-09', '2027-02-30', 'tomorrow']) {
      expect(errors(box({ discountPrice: '90', discountUntil: day })), day).toEqual({ discountUntil: { code: 'P36' } });
    }
  });

  it('[002-AC23] a discount without a box price gets P39', () => {
    expect(errors(form({ discountPrice: '10', discountUntil: TODAY }))).toEqual({ discountPrice: { code: 'P39' } });
  });

  it('[002-AC38] a last day without a price gets P10 at the price', () => {
    expect(errors(box({ discountUntil: TODAY }))).toEqual({ discountPrice: { code: 'P10' } });
  });

  it('[002-AC19] the day is the day in Dushanbe', () => {
    expect(dushanbeDay(new Date('2027-01-10T18:59:59Z'))).toBe('2027-01-10');
    expect(dushanbeDay(new Date('2027-01-10T19:00:00Z'))).toBe('2027-01-11');
  });
});
