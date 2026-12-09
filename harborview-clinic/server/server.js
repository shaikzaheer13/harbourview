require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');

for (const key of ['MONGODB_URI', 'SESSION_SECRET']) {
  if (!process.env[key]) {
    console.error(`❌ Missing environment variable: ${key}. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URLS = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((x) => x.trim()).filter(Boolean);

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: (origin, callback) => { if (!origin || CLIENT_URLS.includes(origin)) return callback(null, true); return callback(new Error('Origin not allowed by CORS')); }, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' } }));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Harborview Clinic API is running' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/patients', require('./routes/patientRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/specializations', require('./routes/specializationRoutes'));
app.use('/api/availability', require('./routes/availabilityRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

connectDB()
  .then(() => app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`)))
  .catch((err) => {
    console.error('❌ Could not start server:', err.message);
    process.exit(1);
  });
