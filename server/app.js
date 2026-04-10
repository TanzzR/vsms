// ─────────────────────────────────────────────────────────────────
// app.js  —  VSMS Express Application
// Vehicle Service Management System — REST API
// ─────────────────────────────────────────────────────────────────
require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const app = express();

// ── Middleware ────────────────────────────────────────────────────
app.use(express.static('public'));
app.use(cors());                        // allow all origins (dev)
app.use(express.json());                // parse JSON bodies
app.use(express.urlencoded({ extended: true }));

// Request logger (dev only)
if (process.env.NODE_ENV === 'development') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });
}
const path = require('path');

app.use(express.static(path.join(__dirname, 'public')));
// ── Routes ───────────────────────────────────────────────────────
app.use('/api/customers',    require('./routes/customers'));
app.use('/api/vehicles',     require('./routes/vehicles'));
app.use('/api/mechanics',    require('./routes/mechanics'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/jobcards',     require('./routes/jobcards'));
app.use('/api/services',     require('./routes/services'));
app.use('/api/spareparts',   require('./routes/spareparts'));
app.use('/api/invoices',     require('./routes/invoices'));
app.use('/api/payments',     require('./routes/payments'));
app.use('/api/reports',      require('./routes/reports'));

// ── Health Check ─────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'running',
    app:    'Vehicle Service Management System API',
    version: '1.0.0',
    endpoints: [
      'GET  /api/customers',
      'GET  /api/vehicles',
      'GET  /api/mechanics',
      'GET  /api/appointments',
      'GET  /api/jobcards',
      'GET  /api/services',
      'GET  /api/spareparts',
      'GET  /api/invoices',
      'GET  /api/payments',
      'GET  /api/reports/revenue',
      'GET  /api/reports/lowstock',
    ]
  });
});

// ── 404 Handler ──────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.url });
});

// ── Global Error Handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({
    error:   'Internal server error',
    message: err.message
  });
});

// ── Start Server ─────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚗  VSMS API running on http://localhost:${PORT}`);
  console.log(`📋  Health check: http://localhost:${PORT}/\n`);
});
