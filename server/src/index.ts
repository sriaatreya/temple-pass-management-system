import express from 'express';
import cors from 'cors';
import path from 'path';
import { initializeDatabase } from './db/database';
import authRoutes from './routes/auth';
import departmentRoutes from './routes/departments';
import dutyPointRoutes from './routes/dutyPoints';
import dutyPassRoutes from './routes/dutyPass';
import vehiclePassRoutes from './routes/vehiclePass';
import childrenTagRoutes from './routes/childrenTags';
import passSettingsRoutes from './routes/passSettings';
import dashboardRoutes from './routes/dashboard';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files (photos, QR codes, settings images)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/uploads/photo', express.static(path.join(__dirname, '../uploads/photo')));
app.use('/uploads/qr', express.static(path.join(__dirname, '../uploads/qr')));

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

// Initialize database and start server
initializeDatabase();
console.log(`Server ready on port ${PORT}`);

export default app;

// Start server if this is the main module
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Temple Pass Management System API running on http://localhost:${PORT}`);
  });
}
