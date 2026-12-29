// Developer only: creates the admin account or changes its password.
// Usage: npm run admin -- 900000001     (the password is typed, never passed as an argument)
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { saveAdmin } from '../api/auth/admin-account.js';
import { loadConfig } from '../api/config.js';
import { connect, migrateDatabase } from '../api/db/database.js';
import { acceptablePassword, normalizePhone } from '../contracts/index.js';

/** Shows a star for every letter, so it is clear that the typing arrives while the password itself stays hidden. */
function ask(prompt: string): Promise<string> {
  const output = new Writable({
    write(_chunk, _encoding, done) {
      process.stdout.write(`\r\x1b[K${prompt}${'*'.repeat(reader.line?.length ?? 0)}`);
      done();
    },
  });
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    reader.question(prompt, (answer) => {
      reader.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const phone = normalizePhone(process.argv[2]);
if (!phone) throw new Error('Usage: npm run admin -- <9 digits after +992>');
const password = await ask('Password (at least 8 characters): ');
if (!acceptablePassword(password, await ask('Again: '))) throw new Error('Too short, or the two do not match.');

const database = connect(loadConfig().databaseUrl);
await migrateDatabase(database.db);
await saveAdmin(database.db, { phone, password, now: new Date() });
await database.close();
console.log(`Admin ${phone} saved.`);
