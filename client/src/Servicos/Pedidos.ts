import type { Pedido } from '../interfaces';

const API_URL = 'http://localhost:5001/api/pedidos';

interface NovoPedido {
  titulo: string;
  categoria: string;
  descricao: string;
  etiquetas: string[];
  submetido_por: string;
}

interface AtualizacaoPedido {
  titulo: string;
  categoria: string;
  descricao: string;
  etiquetas: string[];
  versao: number;
}

export async function obterPedidos(signal?: AbortSignal): Promise<Pedido[]> {
  const response = await fetch(API_URL, { signal });

  if (!response.ok) {
    throw new Error('Erro ao carregar pedidos.');
  }

  return response.json();
}

export async function criarPedido(dados: NovoPedido): Promise<void> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

  if (!response.ok) {
    throw new Error('Erro ao submeter pedido.');
  }
}

export async function atualizarPedido(
  id: number,
  dados: AtualizacaoPedido,
): Promise<Pedido> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });

  if (!response.ok) {
    const resultado = await response.json().catch(() => null);
    throw new Error(
      resultado?.error || `Erro ao guardar o pedido (${response.status}).`,
    );
  }

  return response.json();
}

export async function atualizarEstadoPedido(
  id: number,
  estado: string,
): Promise<void> {
  const response = await fetch(`${API_URL}/${id}/estado`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ estado }),
  });

  if (!response.ok) {
    throw new Error('Não foi possível atualizar o estado do pedido.');
  }
}
export interface VersaoAnterior {
  versao: number;
  titulo: string;
  categoria: string;
  descricao: string;
  etiquetas: string[];
  arquivada_em: string;
}

export interface RespostaDetalhePedido {
  pedido: { versao: number };
  historico: VersaoAnterior[];
}

export async function obterDetalhePedido(
  id: number,
  signal?: AbortSignal,
): Promise<RespostaDetalhePedido> {
  const response = await fetch(`${API_URL}/${id}`, { signal });

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar o histórico (${response.status}).`,
    );
  }

  return response.json();
}

const CHAVE_UTILIZADOR = 'feature-request-utilizador-id';

function obterIdUtilizador(): string {
  let utilizadorId = localStorage.getItem(CHAVE_UTILIZADOR);

  if (!utilizadorId) {
    utilizadorId = crypto.randomUUID();
    localStorage.setItem(CHAVE_UTILIZADOR, utilizadorId);
  }

  return utilizadorId;
}

export async function votarPedido(
  id: number,
): Promise<{ mensagem: string; votos: number }> {
  const response = await fetch(`${API_URL}/${id}/voto`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      utilizador_id: obterIdUtilizador(),
    }),
  });

  const resultado = await response.json();

  if (!response.ok) {
    throw new Error(resultado.error || 'Não foi possível votar.');
  }

  return resultado;
}
