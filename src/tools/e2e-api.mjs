// The API for browser tests: a fresh database, SMS written to a file the tests read. In front of it stands a small
// proxy, so a test can make the API fail for its own browser only (cookie `e2e_fail=1`).
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import http from 'node:http';
import pg from 'pg';
import { start } from './pg.mjs';

const API = 3102;
start();
const client = new pg.Client({ connectionString: 'postgres://farmoish@127.0.0.1:54329/postgres' });
await client.connect();
await client.query('drop database if exists farmoish_e2e with (force)');
await client.query('create database farmoish_e2e');
await client.end();
rmSync('.local/e2e-files', { recursive: true, force: true });
rmSync('.local/e2e-sms.log', { force: true });

const api = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', '--tsconfig', 'src/api/tsconfig.json', 'src/api/main.ts'], {
  stdio: ['ignore', 'pipe', 'inherit'],
  env: {
    ...process.env,
    DATABASE_URL: 'postgres://farmoish@127.0.0.1:54329/farmoish_e2e',
    PUBLIC_URL: 'http://localhost:3100',
    PORT: String(API),
    FILES_DIR: '.local/e2e-files',
    SMS_OUTBOX: '.local/e2e-sms.log',
    SMS_OUTBOX_REFUSE: '+99250',
  },
});
api.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => api.kill());

const proxy = http.createServer((request, response) => {
  if (/(^|; )e2e_fail=1/.test(request.headers.cookie ?? '')) return void response.writeHead(503).end();
  const onward = http.request({ host: '127.0.0.1', port: API, method: request.method, path: request.url, headers: request.headers }, (answer) => {
    response.writeHead(answer.statusCode, answer.headers);
    answer.pipe(response);
  });
  onward.on('error', () => response.destroy());
  request.pipe(onward);
});
// As in the API itself: the site keeps its connections.
proxy.keepAliveTimeout = 75_000;
// The tests start when this port answers, so it opens only once the API is up.
api.stdout.on('data', (text) => {
  process.stdout.write(text);
  if (String(text).includes('api: http') && !proxy.listening) proxy.listen(3101, '127.0.0.1');
});
