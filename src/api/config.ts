export interface Config {
  databaseUrl: string;
  appSecret: string;
  publicUrl: string;
  port: number;
  filesDir: string;
  smsProvider: 'outbox';
  production: boolean;
}

/** Development has built-in defaults; production refuses to start without its own settings. */
export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const production = env.NODE_ENV === 'production';
  const provider = env.SMS_PROVIDER ?? 'outbox';
  if (production) {
    for (const name of ['APP_SECRET', 'DATABASE_URL', 'PUBLIC_URL']) {
      if (!env[name]) throw new Error(`${name} is required in production`);
    }
    if (provider === 'outbox') throw new Error('SMS_PROVIDER=outbox writes codes to a file and cannot run in production');
  }
  if (provider !== 'outbox') throw new Error(`Unknown SMS_PROVIDER: ${provider}`);
  return {
    databaseUrl: env.DATABASE_URL ?? 'postgres://farmoish@127.0.0.1:54329/farmoish',
    appSecret: env.APP_SECRET ?? 'development-only-secret',
    publicUrl: (env.PUBLIC_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
    port: Number(env.PORT ?? 3001),
    filesDir: env.FILES_DIR ?? '.local/files',
    smsProvider: provider,
    production,
  };
}
