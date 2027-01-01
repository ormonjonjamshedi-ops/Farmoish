import { describe, expect, it } from 'vitest';
import { deliveryDays, noticeText, parseCard, PAYMENTS } from './order.js';

describe('orders', () => {
  it('[004-AC2] a card number is 16 digits, with or without spaces', () => {
    expect(parseCard('1234 5678 9012 3456')).toBe('1234567890123456');
    expect(parseCard('1234567890123456')).toBe('1234567890123456');
    for (const wrong of ['', '1234', '12345678901234567', '1234-5678-9012-3456', 'abcd567890123456']) expect(parseCard(wrong), wrong).toBeNull();
    expect(PAYMENTS).toEqual(['cash', 'card', 'credit']);
  });

  it('[004-AC31] a delivery day is from today to seven days after the day of acceptance', () => {
    expect(deliveryDays('2027-01-01')).toEqual({ first: '2027-01-01', last: '2027-01-08' });
    expect(deliveryDays('2027-01-05', '2027-01-01')).toEqual({ first: '2027-01-05', last: '2027-01-08' });
    expect(deliveryDays('2026-12-28')).toEqual({ first: '2026-12-28', last: '2027-01-04' });
    expect(deliveryDays('2027-02-25')).toEqual({ first: '2027-02-25', last: '2027-03-04' });
  });

  it('[004-AC43] a return without a reason ends after its first sentence', () => {
    const values = { name: 'Орди', number: '123456' };
    expect(noticeText('P66', 'tg', values)).toBe('«Орди» заявкаи № 123456-ро возврат кард');
    expect(noticeText('P66', 'ru', values)).toBe('«Орди» вернул заявку № 123456');
    expect(noticeText('P66', 'tg', { ...values, reason: 'Шакар нест' })).toContain('Сабаб: Шакар нест');
    expect(noticeText('P67', 'tg', values)).toBe('Farmoish заявкаи № 123456-ро бекор кард');
  });
});
