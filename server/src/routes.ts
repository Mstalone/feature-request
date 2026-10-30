import { Router } from 'express';
import pool from './db';

const router = Router();

// Obter todos os pedidos
router.get('/pedidos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM pedidos ORDER BY id DESC');
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao buscar pedidos:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// Criar um novo pedido
router.post('/pedidos', async (req, res) => {
  try {
    const { titulo, categoria, descricao, submetido_por } = req.body;
    
    if (!titulo || !categoria || !descricao) {
      return res.status(400).json({ error: 'Preenche todos os campos obrigatórios.' });
    }

    const query = `
      INSERT INTO pedidos (titulo, categoria, descricao, submetido_por)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const values = [titulo, categoria, descricao, submetido_por || 'Utilizador'];
    
    const newPedido = await pool.query(query, values);
    res.status(201).json(newPedido.rows[0]);
  } catch (error) {
    console.error('Erro ao criar pedido:', error);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

export default router;