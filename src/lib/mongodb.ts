import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';

const DEFAULT_MONGODB_URI = 'mongodb+srv://prish7com_db_user:TXPSU8Oe9niqqpCS@cluster0.tbinqfi.mongodb.net/godown?retryWrites=true&w=majority';

/**
 * Resolve MongoDB URI dynamically. In Next.js dev mode, reading `.env.local` directly
 * prevents stale `process.env.MONGODB_URI` values cached across hot reloads without a manual restart.
 */
function resolveMongoUri(): string {
  if (process.env.NODE_ENV === 'development') {
    try {
      const envLocalPath = path.join(process.cwd(), '.env.local');
      if (fs.existsSync(envLocalPath)) {
        const content = fs.readFileSync(envLocalPath, 'utf8');
        const match = content.match(/^MONGODB_URI=(.+)$/m);
        if (match && match[1]) {
          return match[1].trim().replace(/^["']|["']$/g, '');
        }
      }
    } catch {
      // Fallback cleanly to process.env / default
    }
  }
  return process.env.MONGODB_URI || DEFAULT_MONGODB_URI;
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  uri?: string;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

export async function connectToDatabase() {
  const mongoUri = process.env.MONGODB_URI || DEFAULT_MONGODB_URI;

  if (cached!.conn && cached!.uri === mongoUri) {
    return cached!.conn;
  }

  if (cached!.conn && cached!.uri !== mongoUri) {
    try {
      await mongoose.disconnect();
    } catch {
      // Ignore disconnect errors when switching URI
    }
    cached!.conn = null;
    cached!.promise = null;
  }

  if (!cached!.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10, // Prevent connection exhaustion on VPS
      minPoolSize: 2,
      socketTimeoutMS: 45000,
    };

    cached!.uri = mongoUri;
    cached!.promise = mongoose.connect(mongoUri, opts).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}
