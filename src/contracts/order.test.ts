import { describe, expect, it } from 'vitest';
import { claimAnswerBy, claimQuantity, CLAIM_REASONS, deliveryDays, noticeText, ORDER_STATUSES, parseCard, PAYMENTS } from './order.js';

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

  it('[005-AC16] a returned quantity is a whole number from 1 to the ordered one', () => {
    expect(claimQuantity('1', 3)).toBe(1);
    expect(claimQuantity('3', 3)).toBe(3);
    for (const wrong of ['', '0', '4', '1.5', '-1', 'x']) expect(claimQuantity(wrong, 3), wrong).toBeNull();
  });

  it('[005-AC25] the last day for an answer is the third day after the return', () => {
    expect(claimAnswerBy('2027-01-04')).toBe('2027-01-07');
    expect(claimAnswerBy('2027-02-27')).toBe('2027-03-02');
    expect(CLAIM_REASONS).toEqual(['short', 'broken', 'wrong']);
    expect(ORDER_STATUSES).toContain('claimed');
  });

  it('[005-AC24] a rejection without a reason says nothing about one', () => {
    expect(noticeText('P91', 'tg', {})).toBe('Фирма возвратро рад кард');
    expect(noticeText('P91', 'ru', {})).toBe('Фирма отклонила возврат');
    expect(noticeText('P91', 'tg', { reason: 'Мол дуруст аст' })).toBe('Фирма возвратро рад кард. Сабаб: Мол дуруст аст');
  });

  it('[005-AC35] the notice of a rejection without a reason ends after its first sentence', () => {
    const values = { name: 'Орди', number: '123456' };
    expect(noticeText('P84', 'tg', values)).toBe('«Орди» возврати заявкаи № 123456-ро рад кард');
    expect(noticeText('P84', 'ru', values)).toBe('«Орди» отклонил возврат по заявке № 123456');
    expect(noticeText('P84', 'tg', { ...values, reason: 'x' })).toContain('Сабаб: x');
  });
});
