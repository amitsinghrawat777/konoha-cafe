require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const socketHandler = require('./socket/socketHandler');

// Connect Database
connectDB();

const app = express();
const server = http.createServer(app);

// Allowed origins for CORS (main client + QR ordering app)
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173' || 'http://localhost:3000',
  process.env.ITADAKI_URL || 'http://localhost:3000',
];

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

// Socket handler
socketHandler(io);

// Middleware
app.use(helmet());
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per 15 mins for auth
  message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes' }
});

app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none');
  next();
});

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, curl, Postman, healthchecks)
    if (!origin) return callback(null, true);

    // Always allow exact-match known origins
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Allow any Vercel preview/branch deployment (*.vercel.app)
    if (/^https:\/\/[\w-]+(\.vercel\.app)$/.test(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`CORS: origin '${origin}' not allowed`));
  },
  credentials: true
}));
app.use(express.json({
  verify: (req, res, buf) => {
    if (req.originalUrl === '/api/subscription/webhooks/stripe') {
      req.rawBody = buf.toString('utf8');
    }
  },
}));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// Attach io to every request
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/tables', require('./routes/tables'));
app.use('/api/floors', require('./routes/floors'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/menu', require('./routes/menu'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/clients', require('./routes/clients'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/restaurant', require('./routes/restaurant'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/categories', require('./routes/category'));
app.use('/api/recipes', require('./routes/recipe'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/discounts', require('./routes/discounts'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/subscription', require('./routes/subscription'));
app.use('/api/search', require('./routes/search'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'ServeOS API is running', timestamp: new Date().toISOString() });
});

// Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════╗
  ║   ServeOS - Konoha Cafe API       ║
  ║   Running on port ${PORT}            ║
  ╚═══════════════════════════════════╝
  `);
});
