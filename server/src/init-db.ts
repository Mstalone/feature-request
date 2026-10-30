import pool from './db';

const createTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pedidos (
        id SERIAL PRIMARY KEY,
        titulo VARCHAR(150) NOT NULL,
        categoria VARCHAR(50) NOT NULL,
        descricao TEXT NOT NULL,
        estado VARCHAR(30) DEFAULT 'Em revisão',
        votos INT DEFAULT 0,
        submetido_por VARCHAR(100) DEFAULT 'Utilizador'
      );
    `);
    console.log('Tabela "pedidos" criada com sucesso na base de dados!');
    process.exit(0);
  } catch (error) {
    console.error('Erro ao criar a tabela:', error);
    process.exit(1);
  }
};

createTable();