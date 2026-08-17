require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
const path = require('path');
const sequelize = require('./config/database');
require('./models/associations');

const authRoutes = require('./routes/auth');
const flexieTypeRoutes = require('./routes/flexieTypes');
const locationRoutes = require('./routes/locations');
const notificationTemplateRoutes = require('./routes/notificationTemplates');
const notificationRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');
const placeRoutes = require('./routes/places');
const placeImageRoutes = require('./routes/placeImages');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const billingRoutes = require('./routes/billing');
const payoutRoutes = require('./routes/payouts');
const reportRoutes = require('./routes/reports');
const designRequestRoutes = require('./routes/designRequests');
const { registerJobs } = require('./jobs');

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: { origin: process.env.FRONTEND_URL || 'http://localhost:3000', methods: ['GET', 'POST'] },
});
app.set('io', io);

app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:8081',  // Expo web dev server
    'http://localhost:19006', // Expo web (older)
    /^http:\/\/192\.168\.\d+\.\d+/,  // LAN devices
    /^http:\/\/10\.\d+\.\d+\.\d+/,
  ],
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
app.use('/api/', limiter);

app.use('/api/auth', authRoutes);
app.use('/api/flexie-types', flexieTypeRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/notification-templates', notificationTemplateRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/places', placeRoutes);
app.use('/api/place-images', placeImageRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/design-requests', designRequestRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

io.on('connection', (socket) => {
  socket.on('join', (userId) => socket.join(`user_${userId}`));
  socket.on('join_admins', () => socket.join('admins'));
});

const PORT = process.env.PORT || 5000;

sequelize.authenticate()
  .then(() => {
    console.log('Database connected');
    return sequelize.sync({ alter: false });
  })
  .then(() => {
    registerJobs(io);
    httpServer.listen(PORT, () => console.log(`FlexieAI backend running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to start:', err);
    process.exit(1);
  });
