import { describe, expect, it } from 'vitest';
import { isUnit, MAX_QUANTITY, parseQuantity, unitPrice, UNITS, type ShopProduct } from './shop.js';

const product: ShopProduct = { id: 'a', name: 'Равған', description: '', code: null, photoId: 'p', boxPrice: 12000, piecesPerBox: 6, piecePrice: null, discount: null };

describe('quantity', () => {
  it('[003-AC18] a whole number from 1 to 10 000, spaces allowed', () => {
    expect(MAX_QUANTITY).toBe(10_000);
    expect(parseQuantity('1')).toBe(1);
    expect(parseQuantity(' 1 000 ')).toBe(1000);
    expect(parseQuantity('10000')).toBe(10_000);
  });

  it('[003-AC18] empty, zero, too many, fractions and other signs are not a quantity', () => {
    for (const text of ['', ' ', '0', '10001', '100000', '-1', '1,5', '1.5', '1e3', 'ду']) expect(parseQuantity(text), text).toBeNull();
  });
});

describe('unit', () => {
  it('[003-AC36] only box and piece are units, nothing chosen is none', () => {
    expect(UNITS).toEqual(['box', 'piece']);
    expect(isUnit('box')).toBe(true);
    for (const value of ['', undefined, null, 'kg', 1]) expect(isUnit(value)).toBe(false);
  });

  it('[003-AC23] the price of a unit counts a discount for the box only', () => {
    expect(unitPrice(product, 'box')).toBe(12000);
    expect(unitPrice(product, 'piece')).toBeNull();
    const cheaper = { ...product, piecePrice: 2500, discount: { price: 9900, until: '2099-01-01' } };
    expect(unitPrice(cheaper, 'box')).toBe(9900);
    expect(unitPrice(cheaper, 'piece')).toBe(2500);
  });
});
