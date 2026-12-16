const path = require('node:path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Do not import the application, models, seeder or migration in this read-only check.
dotenv.config({ path: ['.env.atlas.local', '.env'].map(file => path.join(__dirname, '..', file)) });

async function checkAtlas() {
  const uri = process.env.MONGO_URI?.trim();
  if (!uri || !/^mongodb(\+srv)?:\/\//i.test(uri)) {
    console.error('Set MONGO_URI privately before running the Atlas check.');
    process.exitCode = 1;
    return;
  }
  let client;
  try {
    client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 12000 });
    const hosts = client.options.srvHost
      ? [client.options.srvHost] : client.options.hosts.map(entry => entry.host);
    if (!hosts.length || !hosts.every(host => host?.toLowerCase().endsWith('.mongodb.net'))) {
      console.error('Atlas check skipped. MONGO_URI does not point to an Atlas host.');
      process.exitCode = 1;
      return;
    }
    await client.connect();
    await client.db().command({ ping: 1 }, { timeoutMS: 3000 });
    console.log('Atlas connection and ping succeeded.');
  } catch {
    console.error('Atlas check failed. Check the connection string, database user, DNS and IP access list.');
    process.exitCode = 1;
  } finally {
    if (client) await client.close();
  }
}

checkAtlas().catch(() => {
  console.error('Atlas check did not complete.');
  process.exitCode = 1;
});
