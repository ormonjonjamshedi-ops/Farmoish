// Runs the API and the site together for development.
import { spawn } from 'node:child_process';

const run = (workspace) => spawn(`npm run dev -w ${workspace}`, { stdio: 'inherit', shell: true });
run('@farmoish/api');
run('@farmoish/web');
