import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export interface SmsSender {
  /** Rejects when the SMS service refuses the message. */
  send(phone: string, text: string): Promise<void>;
}
export const SMS = Symbol('sms');

/** Development and tests: the message goes to a local file instead of a phone (plan D8). */
export function outboxSender(file = '.local/sms-outbox.log'): SmsSender {
  return {
    async send(phone, text) {
      await mkdir(dirname(file), { recursive: true });
      await appendFile(file, `${new Date().toISOString()}\t${phone}\t${text}\n`);
    },
  };
}
