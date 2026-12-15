import { Router } from 'express';
import pool from '../db';
import { atualizarPedido, lerConteudo } from '../Pedidos/pedidos';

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

  const estadosPermitidos = ['Em revisão', 'Aprovado', 'Rejeitado'];

  router.patch('/pedidos/:id/estado', async (req, res) => {
  const id = Number(req.params.id);

  if (!/^\d+$/.test(req.params.id) || !inteiroPositivo(id)) {
    return res.status(400).json({ error: 'Identificador de pedido inválido.' });
  }

  const { estado } = req.body;

  if (typeof estado !== 'string' || !estadosPermitidos.includes(estado)) {
    return res.status(400).json({ error: 'Estado inválido.' });
  }

  const result = await pool.query(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *',
    [estado, id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Pedido não encontrado.' });
  }

  res.json(result.rows[0]);
});


// Registar um voto num pedido
router.post('/pedidos/:id/voto', async (req, res) => {
  const id = Number(req.params.id);
  const { utilizador_id } = req.body;

  if (!/^\d+$/.test(req.params.id) || !inteiroPositivo(id)) {
    return res.status(400).json({ error: 'Identificador de pedido inválido.' });
  }

  const formatoUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (typeof utilizador_id !== 'string' || !formatoUUID.test(utilizador_id)) {
    return res.status(400).json({ error: 'Identificador de utilizador inválido.' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const pedido = await client.query(
      'SELECT id FROM pedidos WHERE id = $1',
      [id]
    );

    if (pedido.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Pedido não encontrado.' });
    }

    const voto = await client.query(`
      INSERT INTO pedido_votos (pedido_id, utilizador_id)
      VALUES ($1, $2)
      ON CONFLICT (pedido_id, utilizador_id) DO NOTHING
      RETURNING pedido_id
    `, [id, utilizador_id]);

    if (voto.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Já votaste neste pedido.' });
    }

    const resultado = await client.query(`
      UPDATE pedidos
      SET votos = COALESCE(votos, 0) + 1
      WHERE id = $1
      RETURNING votos
    `, [id]);

    await client.query('COMMIT');

    return res.json({
      mensagem: 'Voto registado com sucesso.',
      votos: resultado.rows[0].votos
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Erro ao registar voto:', error);

    return res.status(500).json({
      error: 'Não foi possível registar o voto.'
    });

  } finally {
    client.release();
  }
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

// Consultar todas as Sprints
router.get('/sprints', async (_req, res) => {
  const result = await pool.query(`
    SELECT s.*,
      COUNT(sp.pedido_id)::int AS total_pedidos
    FROM sprints s
    LEFT JOIN sprint_pedidos sp ON sp.sprint_id = s.id
    GROUP BY s.id
    ORDER BY s.id DESC
  `);

  res.json(result.rows);
});

// Criar uma Sprint
router.post('/sprints', async (req, res) => {
  const { nome, data_inicio, data_fim } = req.body;

  if (
    typeof nome !== 'string' ||
    !nome.trim() ||
    nome.trim().length > 100
  ) {
    return res.status(400).json({ error: 'Nome da Sprint inválido.' });
  }

  const formatoData = /^\d{4}-\d{2}-\d{2}$/;

  if (
    typeof data_inicio !== 'string' ||
    typeof data_fim !== 'string' ||
    !formatoData.test(data_inicio) ||
    !formatoData.test(data_fim) ||
    data_fim < data_inicio
  ) {
    return res.status(400).json({ error: 'Datas da Sprint inválidas.' });
  }

  const result = await pool.query(
    `INSERT INTO sprints (nome, data_inicio, data_fim)
     VALUES ($1, $2, $3) RETURNING *`,
    [nome.trim(), data_inicio, data_fim]
  );

  res.status(201).json(result.rows[0]);
});

// Consultar uma Sprint e os seus pedidos
router.get('/sprints/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!/^\d+$/.test(req.params.id) || !inteiroPositivo(id)) {
    return res.status(400).json({ error: 'Identificador de Sprint inválido.' });
  }

  const sprint = await pool.query(
    'SELECT * FROM sprints WHERE id = $1',
    [id]
  );

  if (sprint.rows.length === 0) {
    return res.status(404).json({ error: 'Sprint não encontrada.' });
  }

  const pedidos = await pool.query(`
    SELECT p.*, sp.estado_execucao
    FROM sprint_pedidos sp
    JOIN pedidos p ON p.id = sp.pedido_id
    WHERE sp.sprint_id = $1
    ORDER BY p.id DESC
  `, [id]);

  res.json({
    ...sprint.rows[0],
    pedidos: pedidos.rows
  });
});

// Associar um pedido aprovado a uma Sprint
router.post('/sprints/:id/pedidos', async (req, res) => {
  const sprintId = Number(req.params.id);
  const pedidoId = req.body.pedido_id;

  if (!/^\d+$/.test(req.params.id) || !inteiroPositivo(sprintId)) {
    return res.status(400).json({ error: 'Identificador de Sprint inválido.' });
  }

  if (!inteiroPositivo(pedidoId)) {
    return res.status(400).json({ error: 'Identificador de pedido inválido.' });
  }

  const sprint = await pool.query(
    'SELECT id FROM sprints WHERE id = $1',
    [sprintId]
  );

  if (sprint.rows.length === 0) {
    return res.status(404).json({ error: 'Sprint não encontrada.' });
  }

  const pedido = await pool.query(
    'SELECT id, estado FROM pedidos WHERE id = $1',
    [pedidoId]
  );

  if (pedido.rows.length === 0) {
    return res.status(404).json({ error: 'Pedido não encontrado.' });
  }

  if (pedido.rows[0].estado !== 'Aprovado') {
    return res.status(400).json({
      error: 'Só podes adicionar pedidos aprovados a uma Sprint.'
    });
  }

  const result = await pool.query(`
    INSERT INTO sprint_pedidos (pedido_id, sprint_id)
    VALUES ($1, $2)
    ON CONFLICT (pedido_id) DO NOTHING
    RETURNING *
  `, [pedidoId, sprintId]);

  if (result.rows.length === 0) {
    return res.status(409).json({
      error: 'Este pedido já está associado a uma Sprint.'
    });
  }

  res.status(201).json(result.rows[0]);
});

// Atualizar o estado de execução de um pedido
router.patch('/sprints/:id/pedidos/:pedidoId/estado', async (req, res) => {
  const sprintId = Number(req.params.id);
  const pedidoId = Number(req.params.pedidoId);
  const { estado_execucao } = req.body;

  if (
    !/^\d+$/.test(req.params.id) ||
    !inteiroPositivo(sprintId) ||
    !/^\d+$/.test(req.params.pedidoId) ||
    !inteiroPositivo(pedidoId)
  ) {
    return res.status(400).json({ error: 'Identificador inválido.' });
  }

  const estadosPermitidos = ['Por iniciar', 'Em progresso', 'Concluído'];

  if (
    typeof estado_execucao !== 'string' ||
    !estadosPermitidos.includes(estado_execucao)
  ) {
    return res.status(400).json({ error: 'Estado de execução inválido.' });
  }

  const result = await pool.query(`
    UPDATE sprint_pedidos
    SET estado_execucao = $1
    WHERE sprint_id = $2 AND pedido_id = $3
    RETURNING *
  `, [estado_execucao, sprintId, pedidoId]);

  if (result.rows.length === 0) {
    return res.status(404).json({
      error: 'Pedido não encontrado nesta Sprint.'
    });
  }

  res.json(result.rows[0]);
});
// Gerar uma proposta de pedido com Inteligência Artificial
router.post('/gerador-ia', async (req, res) => {
  const { ideia } = req.body;

  if (typeof ideia !== 'string' || !ideia.trim()) {
    return res.status(400).json({ error: 'Escreve uma ideia para gerar o pedido.' });
  }

  if (ideia.trim().length > 2000) {
    return res.status(400).json({ error: 'A ideia não pode ultrapassar 2000 caracteres.' });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(503).json({ error: 'A chave da IA não está configurada no servidor.' });
  }

  try {
    const resposta = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          {
            role: 'system',
            content: `És um assistente que ajuda a transformar ideias em pedidos de funcionalidades para uma aplicação.
Responde sempre em português de Portugal.
Cria um título curto, uma categoria adequada e uma descrição clara da funcionalidade.
A descrição deve explicar o que se pretende e qual o benefício para o utilizador.
Devolve apenas um objeto JSON com as propriedades "titulo", "categoria" e "descricao".`
          },
          {
            role: 'user',
            content: ideia.trim()
          }
        ],
        response_format: { type: 'json_object' },
        max_completion_tokens: 500
      })
    });

    if (!resposta.ok) {
      console.error('Erro da API Groq:', resposta.status);
      return res.status(502).json({
        error: 'Não foi possível gerar a proposta. Tenta novamente.'
      });
    }

    const dados = await resposta.json();
    const conteudo = dados.choices?.[0]?.message?.content;

    if (!conteudo) {
      return res.status(502).json({ error: 'A IA não devolveu uma proposta válida.' });
    }

    const proposta = JSON.parse(conteudo);

    if (
      typeof proposta.titulo !== 'string' ||
      typeof proposta.categoria !== 'string' ||
      typeof proposta.descricao !== 'string'
    ) {
      return res.status(502).json({ error: 'A resposta da IA não tem o formato esperado.' });
    }

    res.json({
      titulo: proposta.titulo,
      categoria: proposta.categoria,
      descricao: proposta.descricao
    });
  } catch (error) {
    console.error('Erro no Gerador IA:', error);
    res.status(500).json({ error: 'Ocorreu um erro ao gerar a proposta.' });
  }
});
export default router;