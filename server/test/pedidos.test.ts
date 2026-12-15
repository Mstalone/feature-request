import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, test } from 'node:test';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { schema } from '../src/schema';

dotenv.config({ quiet: true });

const esquemaTeste = `teste_sprint4_${randomBytes(8).toString('hex')}`;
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

  // A API deve usar o esquema temporário criado para estes testes.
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
  url = `http://127.0.0.1:${endereco.port}/api/pedidos`;
});

after(async () => {
  try {
    if (servidor) {
      const instancia = servidor;
      await new Promise<void>((resolve) => instancia.close(() => resolve()));
    }
    if (pool) await pool.end();
    if (esquemaCriado) await admin.query(`DROP SCHEMA ${esquemaTeste} CASCADE`);
  } finally {
    await admin.end();
  }
});

function enviarJson(endereco: string, metodo: 'POST' | 'PUT', dados: object) {
  return fetch(endereco, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
}

test('cria um pedido com etiquetas na versão 1', async () => {
  const resposta = await enviarJson(url, 'POST', pedidoTeste);

  assert.equal(resposta.status, 201);
  const criado = await resposta.json();
  assert.equal(criado.titulo, pedidoTeste.titulo);
  assert.deepEqual(criado.etiquetas, ['Análise', 'CSV']);
  assert.equal(criado.versao, 1);
});

test('rejeita a submissão de um título só com espaços', async () => {
  const resposta = await enviarJson(url, 'POST', { ...pedidoTeste, titulo: '   ' });

  assert.equal(resposta.status, 400);
  assert.ok((await resposta.json()).error);
});

test('guarda a versão anterior quando editamos o pedido', async () => {
  const criacao = await enviarJson(url, 'POST', pedidoTeste);
  assert.equal(criacao.status, 201);
  const original = await criacao.json();
  const enderecoPedido = `${url}/${original.id}`;

  const edicao = await enviarJson(enderecoPedido, 'PUT', {
    ...pedidoTeste,
    titulo: 'Exportar relatórios em CSV',
    versao: original.versao,
  });
  assert.equal(edicao.status, 200);

  const consulta = await fetch(enderecoPedido);
  assert.equal(consulta.status, 200);
  const detalhe = await consulta.json();

  assert.equal(detalhe.pedido.titulo, 'Exportar relatórios em CSV');
  assert.equal(detalhe.pedido.versao, 2);
  assert.equal(detalhe.historico.length, 1);
  assert.equal(detalhe.historico[0].versao, 1);
  assert.equal(detalhe.historico[0].titulo, 'Exportar relatórios');
});

test('regista um voto num pedido e atualiza a contagem', async () => {
  const criacao = await enviarJson(url, 'POST', pedidoTeste);
  assert.equal(criacao.status, 201);

  const pedido = await criacao.json();
  const utilizadorId = '11111111-1111-4111-8111-111111111111';

  const voto = await fetch(`${url}/${pedido.id}/voto`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ utilizador_id: utilizadorId }),
  });

  assert.equal(voto.status, 200);

  const resultado = await voto.json();
  assert.equal(resultado.votos, 1);
});

test('impede o mesmo utilizador de votar duas vezes no mesmo pedido', async () => {
  const criacao = await enviarJson(url, 'POST', pedidoTeste);
  assert.equal(criacao.status, 201);

  const pedido = await criacao.json();
  const utilizadorId = '22222222-2222-4222-8222-222222222222';

  const dadosVoto = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ utilizador_id: utilizadorId }),
  };

  const primeiroVoto = await fetch(`${url}/${pedido.id}/voto`, dadosVoto);
  assert.equal(primeiroVoto.status, 200);

  const segundoVoto = await fetch(`${url}/${pedido.id}/voto`, dadosVoto);
  assert.equal(segundoVoto.status, 409);

  const resultado = await segundoVoto.json();
  assert.equal(resultado.error, 'Já votaste neste pedido.');

  const consulta = await fetch(`${url}/${pedido.id}`);
  assert.equal(consulta.status, 200);

  const detalhe = await consulta.json();
  assert.equal(detalhe.pedido.votos, 1);
});

test('consulta a lista de pedidos', async () => {
  const criacao = await enviarJson(url, 'POST', pedidoTeste);
  assert.equal(criacao.status, 201);

  const pedido = await criacao.json();

  const resposta = await fetch(url);
  assert.equal(resposta.status, 200);

  const pedidos = await resposta.json();

  assert.ok(
    pedidos.some((item: { id: number }) => item.id === pedido.id),
  );
});

test('atualiza o estado de um pedido para Aprovado', async () => {
  const criacao = await enviarJson(url, 'POST', pedidoTeste);
  assert.equal(criacao.status, 201);

  const pedido = await criacao.json();

  const resposta = await fetch(`${url}/${pedido.id}/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado: 'Aprovado' }),
  });

  assert.equal(resposta.status, 200);

  const resultado = await resposta.json();
  assert.equal(resultado.estado, 'Aprovado');
});
test('rejeita um estado inválido', async () => {
  const criacao = await enviarJson(url, 'POST', pedidoTeste);
  const pedido = await criacao.json();

  const resposta = await fetch(`${url}/${pedido.id}/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado: 'Inválido' }),
  });

  assert.equal(resposta.status, 400);
});

test('rejeita um identificador de pedido inválido', async () => {
  const resposta = await fetch(`${url}/abc/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado: 'Aprovado' }),
  });

  assert.equal(resposta.status, 400);
});

test('devolve 404 ao consultar um pedido inexistente', async () => {
  const resposta = await fetch(`${url}/2147483647`);

  assert.equal(resposta.status, 404);
});

test('rejeita uma ideia vazia no Gerador IA', async () => {
  const resposta = await enviarJson(
    url.replace('/pedidos', '/gerador-ia'),
    'POST',
    { ideia: '' },
  );

  assert.equal(resposta.status, 400);

  const resultado = await resposta.json();
  assert.equal(resultado.error, 'Escreve uma ideia para gerar o pedido.');
});

test('rejeita uma ideia que não seja texto no Gerador IA', async () => {
  const resposta = await enviarJson(
    url.replace('/pedidos', '/gerador-ia'),
    'POST',
    { ideia: 123 },
  );

  assert.equal(resposta.status, 400);

  const resultado = await resposta.json();
  assert.equal(resultado.error, 'Escreve uma ideia para gerar o pedido.');
});

test('rejeita uma ideia com mais de 2000 caracteres no Gerador IA', async () => {
  const resposta = await enviarJson(
    url.replace('/pedidos', '/gerador-ia'),
    'POST',
    { ideia: 'A'.repeat(2001) },
  );

  assert.equal(resposta.status, 400);

  const resultado = await resposta.json();
  assert.equal(resultado.error, 'A ideia não pode ultrapassar 2000 caracteres.');
});
