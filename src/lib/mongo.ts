import { MongoClient, type Db, type Collection } from 'mongodb';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

export async function getMongoDb(): Promise<Db> {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI || '';
  const dbName = process.env.MONGO_DB || process.env.MONGODB_DB || 'docenteia';
  if (!uri) throw new Error('Missing MONGO_URI in environment');
  if (cachedDb) return cachedDb;
  if (!cachedClient) {
    cachedClient = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
    await cachedClient.connect();
  }
  cachedDb = cachedClient.db(dbName);
  return cachedDb;
}

export async function getCollection<T = any>(name: string): Promise<Collection<T>> {
  const db = await getMongoDb();
  return db.collection<T>(name);
}


