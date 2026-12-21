import mongoose from 'mongoose';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let memoryServer;

/**
 * Connect to the application database.
 *
 * Production uses the MONGO_URI connection string (MongoDB Atlas).
 * Development can opt into a real, persistent local MongoDB instance via
 * USE_IN_MEMORY_DB=true. This is a genuine mongod binary — not a mock — and
 * its data lives in server/.tmp/mongo-data so `seed` and `dev` share state.
 */
export async function connectDB() {
  mongoose.set('strictQuery', true);

  let uri = process.env.MONGO_URI;

  if (process.env.USE_IN_MEMORY_DB === 'true' || !uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(__dirname, '../.tmp/mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });

    memoryServer = await MongoMemoryServer.create({
      binary: { version: process.env.MONGO_BINARY_VERSION || '7.0.14' },
      instance: { dbName: 'bloodbridge', dbPath, port: 27017 },
    });
    uri = memoryServer.getUri('bloodbridge');
    console.info('[db] Local development MongoDB started at', uri);
  } else {
    console.info('[db] Connecting to configured MongoDB instance...');
  }

  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 15000,
    });
    console.info('[db] MongoDB connected:', mongoose.connection.host);
    return mongoose.connection;
  } catch (error) {
    console.error('[db] Connection failed:', error.message);
    if (memoryServer) await memoryServer.stop();
    process.exit(1);
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

export const isMemoryDb = () => Boolean(memoryServer);
