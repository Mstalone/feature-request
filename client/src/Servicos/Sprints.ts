import type { PedidoSprint } from '../interfaces';

const API_URL = 'http://localhost:5001/api/sprints';

export interface Sprint {
  id: number;
  nome: string;
  data_inicio: string;
  data_fim: string;
  pedidos: PedidoSprint[];
}

export async function obterSprints(): Promise<Sprint[]> {
  const resposta = await fetch(API_URL);

  if (!resposta.ok) {
    throw new Error('Não foi possível carregar as Sprints.');
  }

  const dados: { id: number }[] = await resposta.json();

  return Promise.all(
    dados.map(async (sprint) => {
      const respostaDetalhe = await fetch(`${API_URL}/${sprint.id}`);

      if (!respostaDetalhe.ok) {
        throw new Error('Não foi possível carregar uma Sprint.');
      }

      return respostaDetalhe.json() as Promise<Sprint>;
    })
  );
}

export async function criarSprint(dados: {
  nome: string;
  data_inicio: string;
  data_fim: string;
}): Promise<void> {
  const resposta = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

  if (!resposta.ok) {
    const resultado = await resposta.json().catch(() => null);
    throw new Error(resultado?.error || 'Não foi possível criar a Sprint.');
  }
}

export async function adicionarPedidoSprint(
  sprintId: number,
  pedidoId: number,
): Promise<void> {
  const resposta = await fetch(`${API_URL}/${sprintId}/pedidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pedido_id: pedidoId }),
  });

  if (!resposta.ok) {
    const resultado = await resposta.json().catch(() => null);
    throw new Error(resultado?.error || 'Não foi possível adicionar o pedido.');
  }
}

export async function atualizarEstadoPedidoSprint(
  sprintId: number,
  pedidoId: number,
  estado: string,
): Promise<void> {
  const resposta = await fetch(
    `${API_URL}/${sprintId}/pedidos/${pedidoId}/estado`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado_execucao: estado }),
    }
  );

  if (!resposta.ok) {
    const resultado = await resposta.json().catch(() => null);
    throw new Error(resultado?.error || 'Não foi possível alterar o estado.');
  }
}
