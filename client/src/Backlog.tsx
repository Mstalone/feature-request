
import { useEffect, useState } from 'react';

const API = 'http://localhost:5001/api';

interface Pedido {
  id: number;
  titulo: string;
  categoria: string;
  descricao: string;
  estado: string;
  votos: number;
  submetido_por: string;
}

interface Sprint {
  id: number;
  nome: string;
  data_inicio: string;
  data_fim: string;
  pedidos: (Pedido & { estado_execucao: string })[];
}

export default function Backlog() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [aCarregar, setACarregar] = useState(true);
  const [erro, setErro] = useState('');
  const [nome, setNome] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [pedidoSelecionado, setPedidoSelecionado] = useState<Record<number, string>>({});
  const [aGuardar, setAGuardar] = useState(false);

  const obterDados = async (): Promise<{
    pedidos: Pedido[];
    sprints: Sprint[];
  }> => {
    const [respostaPedidos, respostaSprints] = await Promise.all([
      fetch(`${API}/pedidos`),
      fetch(`${API}/sprints`)
    ]);

    if (!respostaPedidos.ok || !respostaSprints.ok) {
      throw new Error('Não foi possível carregar os dados.');
    }

    const dadosPedidos: Pedido[] = await respostaPedidos.json();
    const dadosSprints = await respostaSprints.json();

    const detalhesSprints: Sprint[] = await Promise.all(
      dadosSprints.map(async (sprint: { id: number }) => {
        const resposta = await fetch(`${API}/sprints/${sprint.id}`);

        if (!resposta.ok) {
          throw new Error('Não foi possível carregar uma Sprint.');
        }

        return resposta.json();
      })
    );

    return {
      pedidos: dadosPedidos,
      sprints: detalhesSprints
    };
  };

  const carregarDados = async () => {
    setErro('');

    try {
      const dados = await obterDados();
      setPedidos(dados.pedidos);
      setSprints(dados.sprints);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setACarregar(false);
    }
  };

  useEffect(() => {
    let ativo = true;

    obterDados()
      .then((dados) => {
        if (!ativo) return;

        setPedidos(dados.pedidos);
        setSprints(dados.sprints);
      })
      .catch((error: unknown) => {
        if (!ativo) return;

        setErro(error instanceof Error ? error.message : 'Erro inesperado.');
      })
      .finally(() => {
        if (ativo) setACarregar(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const idsAssociados = new Set(
    sprints.flatMap((sprint) => sprint.pedidos.map((pedido) => pedido.id))
  );

  const pedidosDisponiveis = pedidos.filter(
    (pedido) => pedido.estado === 'Aprovado' && !idsAssociados.has(pedido.id)
  );

  const criarSprint = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAGuardar(true);
    setErro('');

    try {
      const resposta = await fetch(`${API}/sprints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome,
          data_inicio: dataInicio,
          data_fim: dataFim
        })
      });

      if (!resposta.ok) {
        const dados = await resposta.json();
        throw new Error(dados.error || 'Não foi possível criar a Sprint.');
      }

      setNome('');
      setDataInicio('');
      setDataFim('');
      await carregarDados();
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setAGuardar(false);
    }
  };

  const adicionarPedido = async (sprintId: number) => {
    const pedidoId = Number(pedidoSelecionado[sprintId]);

    if (!pedidoId) return;

    setAGuardar(true);
    setErro('');

    try {
      const resposta = await fetch(`${API}/sprints/${sprintId}/pedidos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pedido_id: pedidoId })
      });

      if (!resposta.ok) {
        const dados = await resposta.json();
        throw new Error(dados.error || 'Não foi possível adicionar o pedido.');
      }

      setPedidoSelecionado((anterior) => ({
        ...anterior,
        [sprintId]: ''
      }));

      await carregarDados();
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setAGuardar(false);
    }
  };

  const alterarEstado = async (
    sprintId: number,
    pedidoId: number,
    estado: string
  ) => {
    setAGuardar(true);
    setErro('');

    try {
      const resposta = await fetch(
        `${API}/sprints/${sprintId}/pedidos/${pedidoId}/estado`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ estado_execucao: estado })
        }
      );

      if (!resposta.ok) {
        const dados = await resposta.json();
        throw new Error(dados.error || 'Não foi possível alterar o estado.');
      }

      await carregarDados();
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setAGuardar(false);
    }
  };

  const formatarData = (data: string) =>
    new Date(data).toLocaleDateString('pt-PT');

  const cartao: React.CSSProperties = {
    background: '#fff',
    padding: '30px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    marginBottom: '24px'
  };

  const campo: React.CSSProperties = {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    marginTop: '6px',
    padding: '12px',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    background: '#f8fafc',
    color: '#1e293b',
    fontSize: '14px'
  };

  const botao: React.CSSProperties = {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: '10px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '500',
    fontSize: '14px'
  };

  const subtitulo: React.CSSProperties = {
    color: '#1e293b',
    fontSize: '20px',
    marginTop: 0,
    marginBottom: '20px'
  };

  return (
    <section>
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ color: '#1e293b', fontSize: '28px', marginBottom: '8px' }}>
          Backlog e Sprints
        </h2>
        <p style={{ color: '#64748b', margin: 0 }}>
          Gere os pedidos aprovados e organize o trabalho em Sprints.
        </p>
      </div>

      {erro && (
        <div style={{
          ...cartao,
          color: '#dc2626',
          border: '1px solid #fecaca',
          background: '#fef2f2'
        }}>
          {erro}
        </div>
      )}

      {aCarregar ? (
        <p style={{ color: '#64748b' }}>A carregar dados...</p>
      ) : (
        <>
          {/* PEDIDOS DISPONÍVEIS */}
          <div style={cartao}>
            <h3 style={subtitulo}>
              Pedidos disponíveis ({pedidosDisponiveis.length})
            </h3>

            {pedidosDisponiveis.length === 0 ? (
              <p style={{ color: '#64748b' }}>
                Não existem pedidos aprovados disponíveis no Backlog.
              </p>
            ) : (
              pedidosDisponiveis.map((pedido) => (
                <div
                  key={pedido.id}
                  style={{ borderTop: '1px solid #e2e8f0', padding: '16px 0' }}
                >
                  <h4 style={{ color: '#1e293b', margin: '0 0 8px' }}>
                    {pedido.titulo}
                  </h4>
                  <p style={{ color: '#64748b', fontSize: '14px', margin: '0 0 8px' }}>
                    {pedido.categoria} · {pedido.votos} votos
                  </p>
                  <p style={{ color: '#475569', fontSize: '14px', margin: 0 }}>
                    {pedido.descricao}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* CRIAR SPRINT */}
          <div style={cartao}>
            <h3 style={subtitulo}>Criar Sprint</h3>

            <form onSubmit={criarSprint}>
              <div style={{ display: 'grid', gap: '18px', maxWidth: '500px' }}>
                <label style={{ color: '#475569', fontSize: '14px', fontWeight: '500' }}>
                  Nome da Sprint
                  <input
                    style={campo}
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: Sprint 1"
                    maxLength={100}
                    required
                  />
                </label>

                <label style={{ color: '#475569', fontSize: '14px', fontWeight: '500' }}>
                  Data de início
                  <input
                    style={campo}
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    required
                  />
                </label>

                <label style={{ color: '#475569', fontSize: '14px', fontWeight: '500' }}>
                  Data de fim
                  <input
                    style={campo}
                    type="date"
                    value={dataFim}
                    min={dataInicio || undefined}
                    onChange={(e) => setDataFim(e.target.value)}
                    required
                  />
                </label>

                <button type="submit" style={botao} disabled={aGuardar}>
                  {aGuardar ? 'A guardar...' : 'Criar Sprint'}
                </button>
              </div>
            </form>
          </div>

          {/* SPRINTS EXISTENTES */}
          <div>
            <h3 style={{ ...subtitulo, fontSize: '22px' }}>
              Sprints existentes ({sprints.length})
            </h3>

            {sprints.length === 0 ? (
              <div style={cartao}>
                <p style={{ color: '#64748b' }}>
                  Ainda não existem Sprints criadas.
                </p>
              </div>
            ) : (
              sprints.map((sprint) => (
                <div key={sprint.id} style={cartao}>
                  <h4 style={{ color: '#1e293b', fontSize: '19px', marginTop: 0 }}>
                    {sprint.nome}
                  </h4>

                  <p style={{ color: '#64748b', fontSize: '14px' }}>
                    {formatarData(sprint.data_inicio)} – {formatarData(sprint.data_fim)}
                  </p>

                  <h4 style={{ color: '#334155', marginTop: '24px' }}>
                    Pedidos da Sprint ({sprint.pedidos.length})
                  </h4>

                  {sprint.pedidos.length === 0 ? (
                    <p style={{ color: '#64748b' }}>
                      Ainda não existem pedidos associados.
                    </p>
                  ) : (
                    sprint.pedidos.map((pedido) => (
                      <div
                        key={pedido.id}
                        style={{
                          borderTop: '1px solid #e2e8f0',
                          padding: '16px 0'
                        }}
                      >
                        <strong style={{ color: '#1e293b' }}>
                          {pedido.titulo}
                        </strong>

                        <p style={{ color: '#64748b', fontSize: '14px' }}>
                          {pedido.categoria}
                        </p>

                        <label style={{ color: '#475569', fontSize: '14px', fontWeight: '500' }}>
                          Estado de execução
                          <select
                            style={{ ...campo, maxWidth: '260px' }}
                            value={pedido.estado_execucao}
                            disabled={aGuardar}
                            onChange={(e) =>
                              alterarEstado(sprint.id, pedido.id, e.target.value)
                            }
                          >
                            <option value="Por iniciar">Por iniciar</option>
                            <option value="Em progresso">Em progresso</option>
                            <option value="Concluído">Concluído</option>
                          </select>
                        </label>
                      </div>
                    ))
                  )}

                  {pedidosDisponiveis.length > 0 && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginTop: '20px'
                    }}>
                      <label style={{ color: '#475569', fontSize: '14px', fontWeight: '500', flex: '1', minWidth: '220px' }}>
                        Adicionar pedido
                        <select
                          style={campo}
                          value={pedidoSelecionado[sprint.id] || ''}
                          onChange={(e) =>
                            setPedidoSelecionado((anterior) => ({
                              ...anterior,
                              [sprint.id]: e.target.value
                            }))
                          }
                        >
                          <option value="">Selecionar pedido aprovado</option>
                          {pedidosDisponiveis.map((pedido) => (
                            <option key={pedido.id} value={pedido.id}>
                              {pedido.titulo}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button
                        type="button"
                        style={botao}
                        disabled={aGuardar || !pedidoSelecionado[sprint.id]}
                        onClick={() => adicionarPedido(sprint.id)}
                      >
                        Adicionar pedido
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}
