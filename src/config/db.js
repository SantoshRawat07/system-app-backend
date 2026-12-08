import mongoose from 'mongoose';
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
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('[db] Connected to MongoDB');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memServer) await memServer.stop();
}
