
import { useEffect, useState } from 'react';

interface Pedido {
  id: number;
  estado: string;
}

interface PedidoSprint {
  id: number;
  estado_execucao: string;
}

interface Sprint {
  id: number;
  pedidos: PedidoSprint[];
}

export default function Metricas() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const carregarMetricas = async () => {
      try {
        const respostaPedidos = await fetch('http://localhost:5001/api/pedidos');
        const respostaSprints = await fetch('http://localhost:5001/api/sprints');

        if (!respostaPedidos.ok || !respostaSprints.ok) {
          throw new Error('Não foi possível carregar as métricas.');
        }

        const dadosPedidos: Pedido[] = await respostaPedidos.json();
        const dadosSprints = await respostaSprints.json();

        const detalhesSprints = await Promise.all(
          dadosSprints.map(async (sprint: { id: number }) => {
            const resposta = await fetch(
              `http://localhost:5001/api/sprints/${sprint.id}`
            );

            if (!resposta.ok) {
              throw new Error('Não foi possível carregar os dados das Sprints.');
            }

            return resposta.json();
          })
        );

        setPedidos(dadosPedidos);
        setSprints(detalhesSprints);
      } catch (error) {
        setErro(
          error instanceof Error ? error.message : 'Ocorreu um erro inesperado.'
        );
      } finally {
        setACarregar(false);
      }
    };

    carregarMetricas();
  }, []);

  const totalPedidos = pedidos.length;

  const emRevisao = pedidos.filter(
    (pedido) => !pedido.estado || pedido.estado === 'Em revisão'
  ).length;

  const aprovados = pedidos.filter(
    (pedido) => pedido.estado === 'Aprovado'
  ).length;

  const rejeitados = pedidos.filter(
    (pedido) => pedido.estado === 'Rejeitado'
  ).length;

  const totalSprints = sprints.length;

  const totalPedidosSprint = sprints.reduce(
    (total, sprint) => total + sprint.pedidos.length,
    0
  );

  const pedidosConcluidos = sprints.reduce(
    (total, sprint) =>
      total + sprint.pedidos.filter(
        (pedido) => pedido.estado_execucao === 'Concluído'
      ).length,
    0
  );

  const progresso = totalPedidosSprint > 0
    ? Math.round((pedidosConcluidos / totalPedidosSprint) * 100)
    : 0;

  const cartoes = [
    { titulo: 'Total de pedidos', valor: totalPedidos, cor: '#1e293b' },
    { titulo: 'Em revisão', valor: emRevisao, cor: '#2563eb' },
    { titulo: 'Aprovados', valor: aprovados, cor: '#16a34a' },
    { titulo: 'Rejeitados', valor: rejeitados, cor: '#dc2626' },
    { titulo: 'Total de Sprints', valor: totalSprints, cor: '#9333ea' },
    { titulo: 'Pedidos em Sprints', valor: totalPedidosSprint, cor: '#2563eb' },
    { titulo: 'Pedidos concluídos', valor: pedidosConcluidos, cor: '#16a34a' },
  ];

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
        Métricas
      </h2>

      <p style={{ color: '#64748b' }}>
        Consulta os indicadores dos pedidos e o progresso das Sprints.
      </p>

      {aCarregar && (
        <p style={{ color: '#64748b' }}>A carregar métricas...</p>
      )}

      {erro && (
        <p style={{ color: '#dc2626' }}>{erro}</p>
      )}

      {!aCarregar && !erro && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '20px',
              marginTop: '25px',
            }}
          >
            {cartoes.map((cartao) => (
              <div
                key={cartao.titulo}
                style={{
                  background: '#fff',
                  padding: '24px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontSize: '28px',
                    fontWeight: 'bold',
                    color: cartao.cor,
                  }}
                >
                  {cartao.valor}
                </div>

                <div
                  style={{
                    color: '#64748b',
                    fontSize: '14px',
                    marginTop: '6px',
                  }}
                >
                  {cartao.titulo}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: '25px',
              padding: '24px',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
            }}
          >
            <h3 style={{ color: '#1e293b', marginTop: 0 }}>
              Progresso das Sprints
            </h3>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
                color: '#64748b',
                fontSize: '14px',
              }}
            >
              <span>
                {pedidosConcluidos} de {totalPedidosSprint} pedidos concluídos
              </span>

              <strong style={{ color: '#1e293b' }}>
                {progresso}%
              </strong>
            </div>

            <div
              style={{
                background: '#e2e8f0',
                height: '12px',
                borderRadius: '10px',
                marginTop: '12px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  background: '#16a34a',
                  width: `${progresso}%`,
                  height: '100%',
                  borderRadius: '10px',
                }}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
