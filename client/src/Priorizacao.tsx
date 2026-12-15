
import { useEffect, useState } from 'react';

interface Pedido {
  id: number;
  titulo: string;
  categoria: string;
  descricao: string;
  estado: string;
  votos: number;
  submetido_por: string;
}

const estiloBotaoPrincipal: React.CSSProperties = {
  background: '#2563eb',
  color: '#fff',
  border: 'none',
  padding: '10px 24px',
  borderRadius: '8px',
  cursor: 'pointer',
  fontWeight: 500,
};

const estiloBotaoSecundario: React.CSSProperties = {
  background: '#e2e8f0',
  color: '#475569',
  border: 'none',
  padding: '10px 20px',
  borderRadius: '8px',
  cursor: 'pointer',
  fontWeight: 500,
};

export default function Priorizacao() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState('');

  const obterPedidos = async (): Promise<Pedido[]> => {
    const resposta = await fetch('http://localhost:5001/api/pedidos');

    if (!resposta.ok) {
      throw new Error('Não foi possível carregar os pedidos.');
    }

    return resposta.json();
  };

  const carregarPedidos = async () => {
    try {
      setErro('');

      const dados = await obterPedidos();
      setPedidos(dados);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setACarregar(false);
    }
  };

  useEffect(() => {
    let ativo = true;

    obterPedidos()
      .then((dados) => {
        if (ativo) {
          setPedidos(dados);
        }
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErro(error instanceof Error ? error.message : 'Erro inesperado.');
        }
      })
      .finally(() => {
        if (ativo) {
          setACarregar(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  const alterarEstado = async (id: number, estado: string) => {
    try {
      setErro('');

      const resposta = await fetch(
        `http://localhost:5001/api/pedidos/${id}/estado`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ estado }),
        }
      );

      if (!resposta.ok) {
        throw new Error('Não foi possível atualizar o estado do pedido.');
      }

      await carregarPedidos();
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro inesperado.');
    }
  };

  const pedidosOrdenados = [...pedidos].sort(
    (a, b) => b.votos - a.votos
  );

  return (
    <section
      style={{
        background: '#fff',
        padding: '30px',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      }}
    >
      <h2 style={{ color: '#1e293b', marginTop: 0 }}>
        Priorização PO
      </h2>

      <p style={{ color: '#64748b' }}>
        Analise os pedidos, consulte os votos e defina a sua prioridade.
      </p>

      {aCarregar && (
        <p style={{ color: '#64748b' }}>A carregar pedidos...</p>
      )}

      {erro && (
        <p style={{ color: '#dc2626' }}>{erro}</p>
      )}

      {!aCarregar && !erro && pedidosOrdenados.length === 0 && (
        <p style={{ color: '#64748b' }}>
          Não existem pedidos para analisar.
        </p>
      )}

      {!aCarregar && pedidosOrdenados.map((pedido) => (
        <div
          key={pedido.id}
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '20px',
            marginTop: '15px',
            background: '#fff',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '15px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h3 style={{ margin: '0 0 8px', color: '#1e293b' }}>
                {pedido.titulo}
              </h3>

              <p style={{ margin: '4px 0', color: '#64748b', fontSize: '14px' }}>
                Categoria: {pedido.categoria}
              </p>

              <p style={{ margin: '4px 0', color: '#64748b', fontSize: '14px' }}>
                Submetido por: {pedido.submetido_por}
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <strong style={{ color: '#1e293b' }}>
                {pedido.votos} votos
              </strong>

              <p style={{ margin: '5px 0', color: '#64748b', fontSize: '14px' }}>
                Estado: {pedido.estado}
              </p>
            </div>
          </div>

          <p style={{ color: '#475569', lineHeight: 1.5 }}>
            {pedido.descricao}
          </p>

          <div
            style={{
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
              marginTop: '15px',
            }}
          >
            <button
              onClick={() => alterarEstado(pedido.id, 'Aprovado')}
              disabled={pedido.estado === 'Aprovado'}
              style={{
                ...estiloBotaoPrincipal,
                opacity: pedido.estado === 'Aprovado' ? 0.5 : 1,
                cursor: pedido.estado === 'Aprovado' ? 'not-allowed' : 'pointer',
              }}
            >
              Aprovar
            </button>

            <button
              onClick={() => alterarEstado(pedido.id, 'Rejeitado')}
              disabled={pedido.estado === 'Rejeitado'}
              style={{
                ...estiloBotaoSecundario,
                opacity: pedido.estado === 'Rejeitado' ? 0.5 : 1,
                cursor: pedido.estado === 'Rejeitado' ? 'not-allowed' : 'pointer',
              }}
            >
              Rejeitar
            </button>

            <button
              onClick={() => alterarEstado(pedido.id, 'Em revisão')}
              disabled={pedido.estado === 'Em revisão'}
              style={{
                ...estiloBotaoSecundario,
                opacity: pedido.estado === 'Em revisão' ? 0.5 : 1,
                cursor: pedido.estado === 'Em revisão' ? 'not-allowed' : 'pointer',
              }}
            >
              Manter em revisão
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
