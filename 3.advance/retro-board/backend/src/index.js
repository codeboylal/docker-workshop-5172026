const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cardRoutes = require('./routes/cards');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI environment variable is required');
  process.exit(1);
}

app.use(cors());
app.use(express.json());

// Health check — used by Docker's HEALTHCHECK instruction
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  const healthy = dbState === 1;
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'error',
    db: states[dbState] || 'unknown',
    uptime: Math.floor(process.uptime()),
  });
});

app.use('/api/cards', cardRoutes);

// Graceful shutdown — Docker sends SIGTERM before killing the container
process.on('SIGTERM', () => {
  console.log('SIGTERM received — shutting down gracefully');
  mongoose.connection.close(() => process.exit(0));
});

// Start listening before connecting to MongoDB so the /api/health endpoint is
// always reachable. Docker's healthcheck would time out if listen() were gated
// inside mongoose.connect().then(), causing the container to be marked unhealthy.
app.listen(PORT, '0.0.0.0', () => console.log(`API listening on port ${PORT}`));

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
