import { useEffect, useState } from 'react';

interface VersaoAnterior {
  versao: number;
  titulo: string;
  categoria: string;
  descricao: string;
  etiquetas: string[];
  arquivada_em: string;
}

interface RespostaDetalhe {
  pedido: { versao: number };
  historico: VersaoAnterior[];
}

export default function HistoricoPedido({ pedidoId }: { pedidoId: number }) {
  const [dados, setDados] = useState<RespostaDetalhe | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function carregarHistorico() {
      try {
        const resposta = await fetch(
          `http://localhost:5001/api/pedidos/${pedidoId}`,
          { signal: controller.signal },
        );

        if (!resposta.ok) {
          throw new Error(`Não foi possível carregar o histórico (${resposta.status}).`);
        }

        const detalhe: RespostaDetalhe = await resposta.json();
        if (!controller.signal.aborted) setDados(detalhe);
      } catch (erro) {
        if (!controller.signal.aborted) {
          setErro(erro instanceof Error ? erro.message : 'Erro ao carregar o histórico.');
        }
      }
    }

    void carregarHistorico();
    return () => controller.abort();
  }, [pedidoId]);

  return (
    <section className="detalhe-historico">
      <h3>Histórico de versões</h3>

      {erro && <p role="alert">{erro}</p>}
      {!dados && !erro && <p role="status">A carregar o histórico…</p>}

      {dados && (
        <>
          <p>Versão atual: <strong>{dados.pedido.versao}</strong></p>

          {dados.historico.length === 0 && <p>Ainda não há versões anteriores.</p>}

          {dados.historico.map((versao) => (
            <details key={versao.versao}>
              <summary>
                Versão {versao.versao} · {new Date(versao.arquivada_em).toLocaleString('pt-PT')}
              </summary>
              <p><strong>{versao.titulo}</strong></p>
              <p>Categoria: {versao.categoria}</p>
              <p className="historico-descricao">{versao.descricao}</p>
              {versao.etiquetas.length > 0 && (
                <p>Etiquetas: {versao.etiquetas.join(', ')}</p>
              )}
            </details>
          ))}
        </>
      )}
    </section>
  );
}