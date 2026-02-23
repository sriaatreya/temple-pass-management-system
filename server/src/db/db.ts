import dotenv from 'dotenv';
dotenv.config();

// eslint-disable-next-line @typescript-eslint/no-var-requires
const sql = require('mssql');

const config = {
  server: process.env.DB_SERVER as string,
  database: process.env.DB_DATABASE as string,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT || '1433'),
  options: {
    trustServerCertificate: true,
    encrypt: false,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool: any;

export async function connectDB() {
  try {
    pool = await sql.connect(config);
    console.log('SQL Server Connected');
  } catch (err) {
    console.error('DB Connection Failed:', err);
    process.exit(1);
  }
}

export function getPool(): any {
  if (!pool) throw new Error('Database not connected!');
  return pool;
}
