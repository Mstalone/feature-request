export interface Proposta {
  titulo: string;
  categoria: string;
  descricao: string;
}

const API_URL = 'http://localhost:5001/api/gerador-ia';

export async function gerarPropostaIA(ideia: string): Promise<Proposta> {
  const resposta = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ideia }),
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    throw new Error(
      dados.error || 'Não foi possível gerar a proposta.',
    );
  }

  return dados;
}