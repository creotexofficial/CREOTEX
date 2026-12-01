import mongoose from 'mongoose';
import dns from 'node:dns';

/**
 * Strip surrounding single/double quotes and normalize whitespace
 */
const stripOuterQuotes = (val) => {
  const trimmed = String(val || '').trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
};

/**
 * Normalize MONGO_URI value (strips whitespace, accidental quotes, or KEY= prefix pasted in hosting UIs)
 */
const sanitizeMongoUri = (rawValue) => {
  let uri = stripOuterQuotes(rawValue);
  if (/^MONGO_URI\s*=/i.test(uri)) {
    uri = stripOuterQuotes(uri.replace(/^MONGO_URI\s*=/i, ''));
  }
  return uri;
};

/**
 * Connect to MongoDB with Mongoose
 * Handles graceful connection, connection state logging, and error handling
 */
const connectDB = async () => {
  const mongoURI = sanitizeMongoUri(process.env.MONGO_URI);

  if (!mongoURI) {
    console.log('\x1b[33m%s\x1b[0m', '---------------------------------------------------------');
    console.log('\x1b[33m%s\x1b[0m', '⚠️  MONGO_URI is not set in environment');
    console.log('\x1b[33m%s\x1b[0m', '👉 Server is running in Standby Mode.');
    console.log('\x1b[33m%s\x1b[0m', '👉 Set MONGO_URI in backend/.env or Render Environment Variables:');
    console.log('\x1b[36m%s\x1b[0m', '   MONGO_URI=mongodb+srv://<username>:<password>@...');
    console.log('\x1b[33m%s\x1b[0m', '---------------------------------------------------------');
    return false;
  }

  if (!mongoURI.startsWith('mongodb://') && !mongoURI.startsWith('mongodb+srv://')) {
    console.error('\x1b[31m%s\x1b[0m', '---------------------------------------------------------');
    console.error('\x1b[31m%s\x1b[0m', '❌ Invalid MONGO_URI format: must start with "mongodb://" or "mongodb+srv://".');
    console.error('\x1b[33m%s\x1b[0m', '👉 Check Render Environment Variables: remove quotes or placeholder text and paste your real Atlas connection string.');
    console.error('\x1b[31m%s\x1b[0m', '---------------------------------------------------------');
    return false;
  }

  try {
    // Some Windows/router DNS configurations reject Atlas SRV lookups even
    // though the cluster nodes are reachable. Use reliable public resolvers
    // only for mongodb+srv connections.
    if (mongoURI.startsWith('mongodb+srv://')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }

    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log('\x1b[32m%s\x1b[0m', '---------------------------------------------------------');
    console.log('\x1b[32m%s\x1b[0m', `✅ MongoDB Connected Successfully: ${conn.connection.host}`);
    console.log('\x1b[32m%s\x1b[0m', `📦 Database Name: ${conn.connection.name}`);
    console.log('\x1b[32m%s\x1b[0m', '---------------------------------------------------------');
    return true;
  } catch (error) {
    console.error('\x1b[31m%s\x1b[0m', '---------------------------------------------------------');
    console.error('\x1b[31m%s\x1b[0m', `❌ MongoDB Connection Failed: ${error.message}`);
    console.error('\x1b[33m%s\x1b[0m', '👉 Please check your MongoDB URI, network/IP whitelist, or credentials.');
    console.error('\x1b[31m%s\x1b[0m', '---------------------------------------------------------');
    return false;
  }
};

export default connectDB;
