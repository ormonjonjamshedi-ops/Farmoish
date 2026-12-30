// Private PostgreSQL for development and tests (ADR-0003): data in .local/pg, 127.0.0.1 only, no password.
// The installed PostgreSQL service is never touched. Usage: node src/tools/pg.mjs start|stop
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const data = join(root, '.local', 'pg');
export const PG_PORT = 54329;
const windowsBin = 'C:/Program Files/PostgreSQL/18/bin';
const bin = process.env.PG_BIN ?? (existsSync(windowsBin) ? windowsBin : '');

function run(tool, args, { quiet = false } = {}) {
  const result = spawnSync(bin ? join(bin, tool) : tool, args, {
    // pg_ctl start leaves a server behind that would keep our pipes open, so nothing is piped.
    stdio: quiet ? 'ignore' : ['ignore', 'ignore', 'inherit'],
  });
  if (result.error) throw new Error(`${tool} not found. Set PG_BIN to the PostgreSQL bin folder.`);
  return result.status;
}

const connect = ['-h', '127.0.0.1', '-p', String(PG_PORT), '-U', 'farmoish', '-w'];

export function start() {
  if (!existsSync(join(data, 'PG_VERSION'))) {
    mkdirSync(join(root, '.local'), { recursive: true });
    if (run('initdb', ['-D', data, '-U', 'farmoish', '-A', 'trust', '-E', 'UTF8', '--locale=C'], { quiet: true })) {
      throw new Error('initdb failed');
    }
  }
  if (run('pg_ctl', ['-D', data, 'status'], { quiet: true }) !== 0) {
    const options = `-p ${PG_PORT} -c listen_addresses=127.0.0.1`;
    if (run('pg_ctl', ['-D', data, '-o', options, '-l', join(root, '.local', 'pg.log'), '-w', 'start'], { quiet: true })) {
      throw new Error('PostgreSQL did not start, see .local/pg.log');
    }
  }
  for (const name of ['farmoish', 'farmoish_test']) run('createdb', [...connect, name], { quiet: true });
}

export function stop() {
  if (existsSync(data)) run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'], { quiet: true });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const action = { start, stop }[process.argv[2]];
  if (!action) throw new Error('Usage: node src/tools/pg.mjs start|stop');
  action();
  console.log(`postgres: ${process.argv[2]} ok`);
}
