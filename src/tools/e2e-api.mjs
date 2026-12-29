// The API for browser tests: a fresh database, its own port, SMS written to a file the tests read.
import { spawn } from 'node:child_process';
import pg from 'pg';
import { start } from './pg.mjs';

start();
const client = new pg.Client({ connectionString: 'postgres://farmoish@127.0.0.1:54329/postgres' });
await client.connect();
await client.query('drop database if exists farmoish_e2e with (force)');
await client.query('create database farmoish_e2e');
await client.end();

const api = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', '--tsconfig', 'src/api/tsconfig.json', 'src/api/main.ts'], {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: 'postgres://farmoish@127.0.0.1:54329/farmoish_e2e',
    PUBLIC_URL: 'http://localhost:3100',
    PORT: '3101',
    FILES_DIR: '.local/e2e-files',
    SMS_OUTBOX: '.local/e2e-sms.log',
  },
});
api.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => api.kill());
