import pool from './db';
import { schema } from './schema';

async function initDb() {
  try {
    await pool.query(schema);
    console.log('Esquema da base de dados atualizado.');
  } catch (error) {
    console.error('Erro ao atualizar o esquema:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

void initDb();