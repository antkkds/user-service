import express from 'express';
import dotenv from 'dotenv';
import { initializeDatabase } from './db.js';
import healthRoutes from './routes/health.js';
import profileRoutes from './routes/profiles.js';
import kycRoutes from './routes/kyc.js';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3002', 10);

// Middleware
app.use(express.json());

// Initialize database tables
initializeDatabase();

// Routes
app.use('/', healthRoutes);
app.use('/api/users', profileRoutes);
app.use('/api/users', kycRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`User service running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

export default app;
