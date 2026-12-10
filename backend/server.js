import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import morgan from 'morgan';
import helmet from 'helmet';
import compression from 'compression';
import mongoose from 'mongoose';

import connectDB from './config/db.js';

// Route Imports
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import slicerRoutes from './routes/slicerRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware Imports
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { protect, adminOnly } from './middleware/authMiddleware.js';
import { getJwtSecret } from './utils/jwtSecret.js';

// Initialize environment variables (check both current dir and backend dir)
dotenv.config();
dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Initialize JWT secret early
getJwtSecret();

// Initialize Express App
const app = express();
app.set('trust proxy', 1);

// Security and Performance Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false,
}));
app.use(compression());

// Strict CORS Configuration
const configuredOrigins = [
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : []),
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
  'https://creotex.shop',
  'https://www.creotex.shop',
  'https://creotex.in',
  'https://www.creotex.in',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
]
  .map((o) => o.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, ''))
  .filter(Boolean);

const isProd = process.env.NODE_ENV === 'production';

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }
    const cleanOrigin = origin.replace(/\/+$/, '');
    const isCreotexDomain = /^https:\/\/([a-z0-9-]+\.)?creotex\.(shop|in|com)$/i.test(cleanOrigin);
    const isCreotexHosted = /^https:\/\/creotex[a-z0-9-]*\.(onrender\.com|vercel\.app|netlify\.app)$/i.test(cleanOrigin);
    const isLocalOrigin = !isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleanOrigin);
    if (configuredOrigins.includes(cleanOrigin) || isCreotexDomain || isCreotexHosted || isLocalOrigin) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Global API Rate Limiter
app.use('/api', apiLimiter);

// Authenticated high-limit JSON parsers ONLY on admin-protected media & settings routes
app.use('/api/media', protect, adminOnly, express.json({ limit: '25mb' }), mediaRoutes);
app.use(
  '/api/settings',
  (req, res, next) => {
    if (req.method === 'PUT' || req.method === 'POST') {
      return protect(req, res, (err) => {
        if (err) return next(err);
        return adminOnly(req, res, (adminErr) => {
          if (adminErr) return next(adminErr);
          return express.json({ limit: '10mb' })(req, res, next);
        });
      });
    }
    return next();
  },
  settingsRoutes
);

app.use(
  '/api/products',
  (req, res, next) => {
    if (req.method === 'PUT' || req.method === 'POST') {
      return protect(req, res, (err) => {
        if (err) return next(err);
        return adminOnly(req, res, (adminErr) => {
          if (adminErr) return next(adminErr);
          return express.json({ limit: '10mb' })(req, res, next);
        });
      });
    }
    return next();
  }
);

// Standard Global Body Parsing Middleware (bounded to 2MB to prevent large-payload DoS)
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Customer CAD uploads are strictly protected (admin only)
app.use('/uploads/cad', protect, adminOnly, express.static(path.join(__dirname, 'uploads', 'cad')));

// Logging Middleware
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Health Check / Root Status Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    name: 'CreotexShop API',
    version: '1.0.0',
    description: 'Robotics, Electronics & Prototyping Hardware E-Commerce API',
    status: 'ONLINE',
    database: process.env.MONGO_URI ? 'CONFIGURED' : 'WAITING_FOR_URI',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      products: '/api/products',
      orders: '/api/orders',
      coupons: '/api/coupons',
      customers: '/api/customers',
      settings: '/api/settings',
      stats: '/api/stats/dashboard',
      uploads: '/api/uploads/cad',
      slicer: '/api/slicer'
    }
  });
});

app.get('/api/health', (req, res) => {
  const readyStateMap = {
    0: 'Disconnected',
    1: 'Connected',
    2: 'Connecting',
    3: 'Disconnecting'
  };
  const dbReadyState = mongoose.connection?.readyState ?? 0;
  const uptimeSeconds = Math.floor(process.uptime());
  res.json({
    status: 'success',
    timestamp: new Date().toISOString(),
    uptime: `${uptimeSeconds}s`,
    uptimeSeconds,
    database: process.env.MONGO_URI ? 'URI Set' : 'URI Missing (Standby)',
    dbState: readyStateMap[dbReadyState] || 'Unknown',
    dbConnected: dbReadyState === 1,
    memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    env: process.env.NODE_ENV || 'development'
  });
});

// API Routes Mounting
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/slicer', slicerRoutes);

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect to Database
  const databaseConnected = await connectDB();
  if (!databaseConnected) {
    console.error('Backend startup stopped because MongoDB is unavailable.');
    process.exitCode = 1;
    return;
  }

  app.listen(PORT, () => {
    console.log('\x1b[36m%s\x1b[0m', '=========================================================');
    console.log('\x1b[36m%s\x1b[0m', `🚀 CreotexShop Backend Server Running on Port: ${PORT}`);
    console.log('\x1b[36m%s\x1b[0m', `🌐 API Base URL: http://localhost:${PORT}/api`);
    console.log('\x1b[36m%s\x1b[0m', `⚡ Healthcheck: http://localhost:${PORT}/api/health`);
    console.log('\x1b[36m%s\x1b[0m', `🛠️  Mode: ${process.env.NODE_ENV || 'development'}`);
    console.log('\x1b[36m%s\x1b[0m', '=========================================================');
  });
};

startServer();

export default app;
