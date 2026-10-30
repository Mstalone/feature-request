import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  user: process.env.DB_USER || 'casa',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'casa',
  password: process.env.DB_PASSWORD || '',
  port: parseInt(process.env.DB_PORT || '5432'),
});

pool.on('connect', () => {
  console.log('Base de dados ligada com sucesso!');
});

export default pool;