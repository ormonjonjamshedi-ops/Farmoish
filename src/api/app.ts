import type { Server } from 'node:http';
import 'reflect-metadata';
import type { Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { originCheck, requestLog } from './access/http.js';
import { AppModule } from './app.module.js';
import type { Config } from './config.js';
import type { Database } from './db/database.js';
import type { FileStore } from './files/store.js';
import { ErrorFilter } from './errors.js';
import type { Clock } from './ports/clock.js';
import type { SmsSender } from './ports/sms.js';

export interface AppOptions {
  config: Config;
  database: Database;
  clock: Clock;
  sms: SmsSender;
  files: FileStore;
  log: (line: string) => void;
  /** Extra controllers, used by tests. */
  controllers?: Type[];
}

export async function createApp({ config, database, clock, sms, files, log, controllers }: AppOptions) {
  const app = await NestFactory.create(AppModule.register({ config, db: database.db, clock, sms, files }, controllers), { logger: false });
  app.setGlobalPrefix('api');
  app.use(requestLog(log), originCheck(config.publicUrl));
  app.useGlobalFilters(new ErrorFilter(log));
  // The site keeps its connections to the API. With the usual 5 seconds a request could meet one that is just being closed.
  (app.getHttpServer() as Server).keepAliveTimeout = 75_000;
  return app;
}
