// Runs the API and the site together for development.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

// npm starts each workspace in its own folder, so the places in .local/ are given from the project's root.
const env = { SMS_OUTBOX: resolve('.local/sms-outbox.log'), FILES_DIR: resolve('.local/files'), ...process.env };
const run = (workspace) => spawn(`npm run dev -w ${workspace}`, { stdio: 'inherit', shell: true, env });
run('@farmoish/api');
run('@farmoish/web');
