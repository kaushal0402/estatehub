const mongoose = require('mongoose');
const { mongoUri } = require('./environment');

const connectDB = async () => {
  const uri = mongoUri();
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 3000 });
    console.log('MongoDB connected.');
  } catch {
    throw new Error('MongoDB connection failed. Check MONGO_URI and database network access.');
  }
};

module.exports = connectDB;
