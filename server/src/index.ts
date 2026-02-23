import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { connectDB } from './db/db';
import authRoutes from './routes/auth';
import departmentRoutes from './routes/departments';
import dutyPointRoutes from './routes/dutyPoints';
import dutyPassRoutes from './routes/dutyPass';
import vehiclePassRoutes from './routes/vehiclePass';
import childrenTagRoutes from './routes/childrenTags';
import passSettingsRoutes from './routes/passSettings';
import dashboardRoutes from './routes/dashboard';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (photos, QR codes, settings images)
app.use('/uploads', express.static(path.join('uploads')));
app.use('/uploads/photo', express.static(path.join('uploads', 'photo')));
app.use('/uploads/qr', express.static(path.join('uploads', 'qr')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/duty-points', dutyPointRoutes);
app.use('/api/duty-pass', dutyPassRoutes);
app.use('/api/vehicle-pass', vehiclePassRoutes);
app.use('/api/children-tags', childrenTagRoutes);
app.use('/api/pass-settings', passSettingsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve client build in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
  });
}

// Connect to SQL Server and start
async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Temple Pass Management System API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
