import mongoose from 'mongoose';
import dns from 'dns';
import path from 'path';
import fs from 'fs';
import { env } from './env.js';

let memServer;

export async function connectDB() {
  let uri = env.mongoUri;
  if (env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve('.mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });
    memServer = await MongoMemoryServer.create({ instance: { dbPath, port: 27018 } });
    uri = memServer.getUri('nepali_rasan_kendra');
    console.log('[db] Embedded MongoDB (dev) started, data in .mongo-data');
  }
  // Some computers report only a local DNS address that refuses the lookup Atlas links need; use public DNS then.
  if (uri.startsWith('mongodb+srv://') && dns.getServers().every((s) => s === '127.0.0.1')) dns.setServers(['8.8.8.8', '1.1.1.1']);
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('[db] Connected to MongoDB');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memServer) await memServer.stop();
}
