import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface FileStore {
  /** Saves the content and returns the name it is kept under. */
  put(content: Buffer): Promise<string>;
  read(name: string): Promise<Buffer>;
  remove(name: string): Promise<void>;
}
export const FILES = Symbol('files');

/** A folder outside the site's public files (plan D9). */
export function diskStore(dir: string): FileStore {
  const path = (name: string) => {
    if (!/^[0-9a-f-]{36}$/.test(name)) throw new Error('Unexpected file name');
    return join(dir, name);
  };
  return {
    async put(content) {
      await mkdir(dir, { recursive: true });
      const name = randomUUID();
      await writeFile(path(name), content, { flag: 'wx' });
      return name;
    },
    read: async (name) => readFile(path(name)),
    remove: async (name) => rm(path(name), { force: true }),
  };
}

/**
 * Removes pictures nothing points to any more, after the change is kept. A picture that cannot be removed is left:
 * nobody can reach it (plan D13), and the change itself has worked.
 */
export const removeUnused = async (store: FileStore, names: string[]) => { await Promise.allSettled(names.map((name) => store.remove(name))); };
