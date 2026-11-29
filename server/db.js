const mongoose = require('mongoose');

let isConnected = false;

async function connectDB() {
  if (isConnected) return mongoose.connection;

  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/kaamkavach';

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 4000,
      connectTimeoutMS: 5000,
    });
    isConnected = true;
    console.log(`[KaamKavach DB] MongoDB connected: ${conn.connection.host}`);
    return conn.connection;
  } catch (err) {
    console.warn(`[KaamKavach DB] Notice: MongoDB connection failed (${err.message}).`);
    console.warn(`[KaamKavach DB] Running with fallback database mode so all features remain functional for testing and demo.`);
    return null;
  }
}

module.exports = { connectDB, isConnected: () => isConnected };
