
import { useEffect, useState } from 'react';

interface Pedido {
  id: number;
  titulo: string;
  estado_execucao: string;
}

interface Sprint {
  id: number;
  nome: string;
  data_inicio: string;
  data_fim: string;
  total_pedidos: number;
  pedidos: Pedido[];
}

export default function Roadmap() {
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const carregarRoadmap = async () => {
      try {
        const resposta = await fetch('http://localhost:5001/api/sprints');

        if (!resposta.ok) {
          throw new Error('Não foi possível carregar as Sprints.');
        }

        const dados: Sprint[] = await resposta.json();

        const sprintsComPedidos = await Promise.all(
          dados.map(async (sprint) => {
            const detalhe = await fetch(
              `http://localhost:5001/api/sprints/${sprint.id}`
            );

            if (!detalhe.ok) {
              throw new Error('Não foi possível carregar os pedidos da Sprint.');
            }

            return detalhe.json();
          })
        );

        setSprints(
          sprintsComPedidos.sort(
            (a, b) =>
              new Date(a.data_inicio).getTime() -
              new Date(b.data_inicio).getTime()
          )
        );
      } catch (error) {
        setErro(
          error instanceof Error ? error.message : 'Erro inesperado.'
        );
      } finally {
        setACarregar(false);
      }
    };

    carregarRoadmap();
  }, []);

  const formatarData = (data: string) =>
    new Date(`${data.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-PT');

  const corEstado = (estado: string) => {
    if (estado === 'Concluído') return '#16a34a';
    if (estado === 'Em progresso') return '#2563eb';
    return '#64748b';
  };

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
        Roadmap Visual
      </h2>

      <p style={{ color: '#64748b' }}>
        Consulta a organização temporal das Sprints e o progresso dos pedidos.
      </p>

      {aCarregar && (
        <p style={{ color: '#64748b' }}>A carregar roadmap...</p>
      )}

      {erro && (
        <p style={{ color: '#dc2626' }}>{erro}</p>
      )}

      {!aCarregar && !erro && sprints.length === 0 && (
        <p style={{ color: '#64748b' }}>
          Ainda não existem Sprints para apresentar.
        </p>
      )}

      {!aCarregar && sprints.map((sprint) => {
        const concluidos = sprint.pedidos.filter(
          (pedido) => pedido.estado_execucao === 'Concluído'
        ).length;

        const progresso = sprint.pedidos.length > 0
          ? Math.round((concluidos / sprint.pedidos.length) * 100)
          : 0;

        return (
          <div
            key={sprint.id}
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '24px',
              marginTop: '20px',
              background: '#fff',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '15px',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h3 style={{ color: '#1e293b', margin: '0 0 8px' }}>
                  {sprint.nome}
                </h3>

                <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>
                  {formatarData(sprint.data_inicio)} – {formatarData(sprint.data_fim)}
                </p>
              </div>

              <strong style={{ color: '#1e293b' }}>
                {progresso}% concluído
              </strong>
            </div>

            <div
              style={{
                background: '#e2e8f0',
                height: '10px',
                borderRadius: '10px',
                marginTop: '18px',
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

            <p style={{ color: '#64748b', fontSize: '14px' }}>
              {concluidos} de {sprint.pedidos.length} pedidos concluídos
            </p>

            <h4 style={{ color: '#334155', marginTop: '24px' }}>
              Pedidos da Sprint
            </h4>

            {sprint.pedidos.length === 0 && (
              <p style={{ color: '#64748b' }}>
                Esta Sprint ainda não tem pedidos.
              </p>
            )}

            {sprint.pedidos.map((pedido) => (
              <div
                key={pedido.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '14px 12px',
                  borderTop: '1px solid #e2e8f0',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ color: '#334155', fontSize: '14px' }}>
                  {pedido.titulo}
                </span>

                <span
                  style={{
                    color: corEstado(pedido.estado_execucao),
                    fontWeight: 600,
                    fontSize: '14px',
                  }}
                >
                  {pedido.estado_execucao}
                </span>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
