import app from './app.js';
import { env, isProd } from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureLocalDb } from './config/localDb.js';
import { seedAll } from './seeds/seed.js';

// In development, wait for the database instead of crashing, so the API recovers on its own.
async function connectWithRetry() {
  for (;;) {
    try {
      if (!isProd && !env.useMemoryDb) await ensureLocalDb(env.mongoUri);
      return await connectDB();
    } catch (e) {
      if (isProd || env.useMemoryDb) throw e;
      console.error(`[db] MongoDB is unreachable (${e.message}). Retrying in 3 seconds...`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

try {
  await connectWithRetry();
  await seedAll({ demo: env.seedDemo });
  app.listen(env.port, () => console.log(`[api] http://localhost:${env.port}/api  (${env.nodeEnv})`));
} catch (e) {
  console.error('Failed to start server:', e.message);
  if (/ECONNREFUSED|ServerSelection/i.test(e.message)) console.error('MongoDB is unreachable. Start MongoDB or run `npm run dev:memory`.');
  process.exit(1);
}
