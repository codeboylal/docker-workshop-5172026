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
  res.json({
    status: 'ok',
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

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, '0.0.0.0', () => console.log(`API listening on port ${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
