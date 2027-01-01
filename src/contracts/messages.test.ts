import { describe, expect, it } from 'vitest';
import { messages, formatMessage, type MessageKey } from './messages.js';

const keys = Array.from({ length: 91 }, (_, i) => `P${String(i + 1).padStart(2, '0')}`) as MessageKey[];
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('messages', () => {
  it('[001-AC3] every message exists in tg and ru', () => {
    expect(Object.keys(messages).sort()).toEqual(keys);
    for (const key of keys) {
      expect(messages[key].tg.trim(), key).not.toBe('');
      expect(messages[key].ru.trim(), key).not.toBe('');
      expect(placeholders(messages[key].ru), key).toEqual(placeholders(messages[key].tg));
    }
  });

  it('[003-AC18] the messages of the basket name their values', () => {
    expect(placeholders(messages.P42.tg)).toEqual(['price']);
    expect(placeholders(messages.P45.tg)).toEqual(['new', 'old']);
    expect(placeholders(messages.P47.tg)).toEqual(['count']);
    expect(formatMessage('P46', 'tg')).toBe('Коробка ё штукро интихоб кунед');
  });

  it('[004-AC31] the messages of orders name their values', () => {
    expect(placeholders(messages.P50.tg)).toEqual(['number']);
    expect(placeholders(messages.P56.tg)).toEqual(['day']);
    expect(placeholders(messages.P58.tg)).toEqual(['reason']);
    expect(placeholders(messages.P61.tg)).toEqual(['name', 'number']);
    expect(placeholders(messages.P64.tg)).toEqual(['day', 'name', 'number']);
    expect(placeholders(messages.P66.tg)).toEqual(['name', 'number', 'reason']);
    expect(formatMessage('P49', 'tg')).toBe('Намуди пардохтро интихоб кунед');
  });

  it('[001-AC3] placeholders are filled in the chosen language', () => {
    expect(formatMessage('P01', 'ru', { code: '123456' })).toContain('123456');
    expect(formatMessage('P01', 'tg', { code: '123456' })).not.toContain('{');
  });
});
