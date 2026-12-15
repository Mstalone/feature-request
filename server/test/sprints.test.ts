
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { schema } from '../src/schema';

dotenv.config({ quiet: true });

const esquemaTeste = `teste_sprint5_${randomBytes(8).toString('hex')}`;

const admin = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'casa',
  database: process.env.DB_NAME || 'casa',
  password: process.env.DB_PASSWORD || '',
});

let servidor: Server | undefined;
let pool: Pool | undefined;
let esquemaCriado = false;
let url = '';

const pedidoTeste = {
  titulo: 'Exportar relatórios',
  categoria: 'Melhoria',
  descricao: 'Permitir exportar relatórios em CSV.',
  etiquetas: ['Análise', 'CSV'],
};

before(async () => {
  await admin.query(`CREATE SCHEMA ${esquemaTeste}`);
  esquemaCriado = true;

  process.env.PGOPTIONS = `-c search_path=${esquemaTeste}`;

  const { default: poolTeste } = require('../src/db') as typeof import('../src/db');
  pool = poolTeste;
  await poolTeste.query(schema);

  const { default: app } = require('../src/app') as typeof import('../src/app');

  servidor = await new Promise<Server>((resolve, reject) => {
    const instancia = app.listen(0, '127.0.0.1', (erro) => {
      if (erro) reject(erro);
      else resolve(instancia);
    });
  });

  const endereco = servidor.address();
  assert.ok(endereco && typeof endereco !== 'string');

  url = `http://127.0.0.1:${endereco.port}/api/sprints`;
});

after(async () => {
  try {
    if (servidor) {
      const instancia = servidor;
      await new Promise<void>((resolve) => instancia.close(() => resolve()));
    }

    if (pool) await pool.end();

    if (esquemaCriado) {
      await admin.query(`DROP SCHEMA ${esquemaTeste} CASCADE`);
    }
  } finally {
    await admin.end();
  }
});

function enviarJson(
  endereco: string,
  metodo: 'POST' | 'PATCH',
  dados: object
) {
  return fetch(endereco, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
}

async function criarSprint() {
  const resposta = await enviarJson(url, 'POST', {
    nome: `Sprint ${randomBytes(4).toString('hex')}`,
    data_inicio: '2026-12-01',
    data_fim: '2026-12-31',
  });

  assert.equal(resposta.status, 201);
  return resposta.json();
}

async function criarPedidoAprovado() {
  const resposta = await enviarJson(
    url.replace('/sprints', '/pedidos'),
    'POST',
    pedidoTeste
  );

  assert.equal(resposta.status, 201);
  const pedido = await resposta.json();

  const aprovacao = await enviarJson(
    `${url.replace('/sprints', '/pedidos')}/${pedido.id}/estado`,
    'PATCH',
    { estado: 'Aprovado' }
  );

  assert.equal(aprovacao.status, 200);

  return pedido;
}

test('cria uma Sprint', async () => {
  const sprint = await criarSprint();

  assert.ok(sprint.id);
  assert.match(sprint.nome, /^Sprint /);
  assert.equal(sprint.data_inicio.slice(0, 10), '2026-12-01');
});

test('rejeita a criação de uma Sprint com nome vazio', async () => {
  const resposta = await enviarJson(url, 'POST', {
    nome: '   ',
    data_inicio: '2026-12-01',
    data_fim: '2026-12-31',
  });

  assert.equal(resposta.status, 400);
});

test('rejeita datas inválidas ou invertidas', async () => {
  const resposta = await enviarJson(url, 'POST', {
    nome: 'Sprint inválida',
    data_inicio: '2026-12-31',
    data_fim: '2026-12-01',
  });

  assert.equal(resposta.status, 400);
});

test('consulta a lista de Sprints', async () => {
  const sprint = await criarSprint();

  const resposta = await fetch(url);

  assert.equal(resposta.status, 200);

  const sprints = await resposta.json();

  assert.ok(
    sprints.some((item: { id: number }) => item.id === sprint.id)
  );
});

test('consulta uma Sprint específica', async () => {
  const sprint = await criarSprint();

  const resposta = await fetch(`${url}/${sprint.id}`);

  assert.equal(resposta.status, 200);

  const resultado = await resposta.json();

  assert.equal(resultado.id, sprint.id);
  assert.deepEqual(resultado.pedidos, []);
});

test('associa um pedido aprovado a uma Sprint', async () => {
  const sprint = await criarSprint();
  const pedido = await criarPedidoAprovado();

  const resposta = await enviarJson(
    `${url}/${sprint.id}/pedidos`,
    'POST',
    { pedido_id: pedido.id }
  );

  assert.equal(resposta.status, 201);

  const resultado = await resposta.json();

  assert.equal(resultado.sprint_id, sprint.id);
  assert.equal(resultado.pedido_id, pedido.id);
});

test('impede a associação de um pedido não aprovado', async () => {
  const sprint = await criarSprint();

  const criacao = await enviarJson(
    url.replace('/sprints', '/pedidos'),
    'POST',
    pedidoTeste
  );

  assert.equal(criacao.status, 201);
  const pedido = await criacao.json();

  const resposta = await enviarJson(
    `${url}/${sprint.id}/pedidos`,
    'POST',
    { pedido_id: pedido.id }
  );

  assert.equal(resposta.status, 400);
});

test('impede a associação duplicada de um pedido', async () => {
  const sprint = await criarSprint();
  const pedido = await criarPedidoAprovado();

  const dados = { pedido_id: pedido.id };

  const primeiraAssociacao = await enviarJson(
    `${url}/${sprint.id}/pedidos`,
    'POST',
    dados
  );

  assert.equal(primeiraAssociacao.status, 201);

  const segundaAssociacao = await enviarJson(
    `${url}/${sprint.id}/pedidos`,
    'POST',
    dados
  );

  assert.equal(segundaAssociacao.status, 409);
});

test('atualiza o estado de execução de um pedido', async () => {
  const sprint = await criarSprint();
  const pedido = await criarPedidoAprovado();

  const associacao = await enviarJson(
    `${url}/${sprint.id}/pedidos`,
    'POST',
    { pedido_id: pedido.id }
  );

  assert.equal(associacao.status, 201);

  const resposta = await enviarJson(
    `${url}/${sprint.id}/pedidos/${pedido.id}/estado`,
    'PATCH',
    { estado_execucao: 'Em progresso' }
  );

  assert.equal(resposta.status, 200);

  const resultado = await resposta.json();

  assert.equal(resultado.estado_execucao, 'Em progresso');
});

test('rejeita um estado de execução inválido', async () => {
  const sprint = await criarSprint();
  const pedido = await criarPedidoAprovado();

  await enviarJson(
    `${url}/${sprint.id}/pedidos`,
    'POST',
    { pedido_id: pedido.id }
  );

  const resposta = await enviarJson(
    `${url}/${sprint.id}/pedidos/${pedido.id}/estado`,
    'PATCH',
    { estado_execucao: 'Inválido' }
  );

  assert.equal(resposta.status, 400);
});

test('devolve 404 ao consultar uma Sprint inexistente', async () => {
  const resposta = await fetch(`${url}/2147483647`);

  assert.equal(resposta.status, 404);
});
