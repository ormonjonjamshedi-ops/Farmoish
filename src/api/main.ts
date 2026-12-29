import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connect, migrateDatabase } from './db/database.js';
import { diskStore } from './files/store.js';
import { systemClock } from './ports/clock.js';
import { outboxSender } from './ports/sms.js';

const config = loadConfig();
const database = connect(config.databaseUrl);
await migrateDatabase(database.db);
const app = await createApp({ config, database, clock: systemClock, sms: outboxSender(process.env.SMS_OUTBOX, process.env.SMS_OUTBOX_REFUSE), files: diskStore(config.filesDir), log: console.log });
// Only the web server in front of it talks to the API.
await app.listen(config.port, '127.0.0.1');
console.log(`api: http://127.0.0.1:${config.port}`);
