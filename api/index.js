import express from 'express';
import { PrismaClient } from '@prisma/client';
import usersRouter from './routes/users.js';
import receiptsRouter from './routes/receipts.js';
import subscriptionsRouter from './routes/subscriptions.js';
import calendarRouter from './routes/calendar.js';
import inboundRouter from './routes/inbound.js';

const app = express();
const prisma = new PrismaClient();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Attach prisma to request
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

// Simple auth middleware for prototype (uses email in header)
app.use('/api', async (req, res, next) => {
  // Skip auth for inbound webhook and signup
  if (req.path.startsWith('/inbound') || req.path === '/users/signup') {
    return next();
  }

  const userEmail = req.headers['x-user-email'];
  if (userEmail) {
    const user = await prisma.user.findUnique({
      where: { email: userEmail }
    });
    if (user) {
      req.userId = user.id;
      req.user = user;
    }
  }
  next();
});

// Routes
app.use('/api/users', usersRouter);
app.use('/api/receipts', receiptsRouter);
app.use('/api/subscriptions', subscriptionsRouter);
app.use('/api/calendar', calendarRouter);
app.use('/api/inbound', inboundRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// For local development
const PORT = process.env.PORT || 3001;
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`API server running on http://localhost:${PORT}`);
  });
}

// Export for Vercel
export default app;
