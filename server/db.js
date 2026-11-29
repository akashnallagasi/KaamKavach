const mongoose = require('mongoose');
const dns = require('dns');

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  const isProd = process.env.NODE_ENV === 'production';
  const mongoURI = process.env.MONGODB_URI || (!isProd ? 'mongodb://127.0.0.1:27017/kaamkavach' : '');

  if (!mongoURI) {
    throw new Error('[KaamKavach DB] MONGODB_URI is required in production.');
  }

  // Ensure SRV DNS lookups work on Windows/restrictive local DNS
  if (mongoURI.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch (e) {
      // ignore if restricted
    }
  }

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 6000,
    });
    console.log(`[KaamKavach DB] MongoDB connected: ${conn.connection.host}`);
    return conn.connection;
  } catch (err) {
    if (isProd) {
      console.error(`[KaamKavach DB] FATAL: MongoDB Atlas connection failed in production (${err.message}).`);
      throw err;
    }
    console.warn(`[KaamKavach DB] Notice: MongoDB connection failed (${err.message}).`);
    console.warn(`[KaamKavach DB] Running with development fallback database mode.`);
    return null;
  }
}

function isConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isConnected };
