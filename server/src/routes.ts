import { Router } from 'express';
import pool from './db';
import { atualizarPedido, lerConteudo } from './pedidos';

const router = Router();
const inteiroPositivo = (valor: unknown): valor is number =>
  typeof valor === 'number' && Number.isInteger(valor) && valor > 0 && valor <= 2147483647;

router.get('/pedidos', async (_req, res) => {
  const result = await pool.query('SELECT * FROM pedidos ORDER BY id DESC');
  res.json(result.rows);
});

router.post('/pedidos', async (req, res) => {
  const conteudo = lerConteudo(req.body);
  if (typeof conteudo === 'string') {
    return res.status(400).json({ error: conteudo });
  }

  const autor = req.body.submetido_por;
  if (autor != null && (typeof autor !== 'string' || [...autor.trim()].length > 100 || autor.includes('\0'))) {
    return res.status(400).json({ error: 'O nome do autor pode ter até 100 caracteres.' });
  }

  const result = await pool.query(`
    INSERT INTO pedidos (titulo, categoria, descricao, submetido_por, etiquetas)
    VALUES ($1, $2, $3, $4, $5) RETURNING *
  `, [conteudo.titulo, conteudo.categoria, conteudo.descricao, autor?.trim() || 'Utilizador', conteudo.etiquetas]);

  res.status(201).json(result.rows[0]);
});

router.get('/pedidos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || !inteiroPositivo(id)) {
    return res.status(400).json({ error: 'Identificador de pedido inválido.' });
  }

  const { rows: [detalhe] } = await pool.query(`
    SELECT row_to_json(p) AS pedido, COALESCE((
      SELECT json_agg(v ORDER BY v.versao DESC)
      FROM pedido_versoes AS v WHERE v.pedido_id = p.id
    ), '[]'::json) AS historico
    FROM pedidos AS p WHERE p.id = $1
  `, [id]);

  if (!detalhe) return res.status(404).json({ error: 'Pedido não encontrado.' });
  res.json(detalhe);
});

router.put('/pedidos/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!/^\d+$/.test(req.params.id) || !inteiroPositivo(id)) {
    return res.status(400).json({ error: 'Identificador de pedido inválido.' });
  }

  const conteudo = lerConteudo(req.body);
  if (typeof conteudo === 'string') {
    return res.status(400).json({ error: conteudo });
  }

  const { versao } = req.body;
  if (!inteiroPositivo(versao) || !Array.isArray(req.body.etiquetas)) {
    return res.status(400).json({ error: 'Indica a versão atual e a lista de etiquetas.' });
  }

  const resultado = await atualizarPedido(pool, id, versao, conteudo);
  if (resultado.status === 'inexistente') {
    return res.status(404).json({ error: 'Pedido não encontrado.' });
  }
  if (resultado.status === 'conflito') {
    return res.status(409).json({ error: 'O pedido foi alterado entretanto. Reabre o detalhe antes de editar.' });
  }

  res.json(resultado.pedido);
});

export default router;