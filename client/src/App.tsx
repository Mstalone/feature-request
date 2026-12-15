import {
  ArrowUpDown,
  BarChart3,
  Bell,
  FileText,
  Kanban,
  LayoutDashboard,
  ListOrdered,
  Map,
  PlusCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
  User
} from 'lucide-react';
import { useEffect, useState } from 'react';
import HistoricoPedido from './HistoricoPedido';
import Backlog from './Backlog';
import Priorizacao from './Priorizacao';
import Roadmap from './Roadmap';
import Gerador from './Gerador';
import Metricas from './Metricas';

interface Pedido {
  id: number;
  titulo: string;
  categoria: string;
  descricao: string;
  estado: string;
  votos: number;
  submetido_por: string;
  etiquetas?: string[];
  versao?: number;
}

export default function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('dashboard');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [pedidoSelecionadoId, setPedidoSelecionadoId] = useState<number | null>(null);
  const [pedidoEmEdicao, setPedidoEmEdicao] = useState<Pedido | null>(null);
  const [erroEdicao, setErroEdicao] = useState('');
  const [aGuardarEdicao, setAGuardarEdicao] = useState(false);
  const [pesquisa, setPesquisa] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [ordenacao, setOrdenacao] = useState('recentes');
  
  // Estados do formulário
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('Funcionalidade');
  const [descricao, setDescricao] = useState('');
  const [etiquetas, setEtiquetas] = useState('');
  const [autor] = useState('Utilizador');

  const fetchPedidos = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/pedidos');
      const data = await response.json();
      setPedidos(data);
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    fetch('http://localhost:5001/api/pedidos', {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Erro ao carregar pedidos.');
        return response.json();
      })
      .then((data: Pedido[]) => {
        if (!controller.signal.aborted) setPedidos(data);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('Erro ao carregar pedidos:', error);
        }
      });

    return () => controller.abort();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo || !descricao) return;

    try {
      const response = await fetch('http://localhost:5001/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo,
          categoria,
          descricao,
          etiquetas: etiquetas.split('\n').map((etiqueta) => etiqueta.trim()).filter(Boolean),
          submetido_por: autor,
        }),
      });

      if (response.ok) {
        setTitulo('');
        setDescricao('');
        fetchPedidos();
        setPaginaAtiva('lista');
      }
    } catch (error) {
      console.error('Erro ao submeter pedido:', error);
    }
  };

  const termoPesquisa = pesquisa.trim().toLocaleLowerCase('pt-PT');
  const categoriasDisponiveis = [...new Set(pedidos.map((pedido) => pedido.categoria))].sort();

  const pedidosFiltrados = pedidos.filter((pedido) => {
    const correspondeAoTexto =
      pedido.titulo.toLocaleLowerCase('pt-PT').includes(termoPesquisa)
      || pedido.descricao.toLocaleLowerCase('pt-PT').includes(termoPesquisa);

    const correspondeACategoria =
      filtroCategoria === '' || pedido.categoria === filtroCategoria;

    return correspondeAoTexto && correspondeACategoria;
  });

  const pedidoSelecionado = pedidos.find(
    (pedido) => pedido.id === pedidoSelecionadoId,
  );

  async function guardarTitulo(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!pedidoEmEdicao || aGuardarEdicao) return;

    const pedido = pedidoEmEdicao;
    const campos = new FormData(evento.currentTarget);
    const novoTitulo = String(campos.get('novoTitulo') ?? '').trim();

    setErroEdicao('');

    if (!novoTitulo) {
      setErroEdicao('Escreve um título para o pedido.');
      return;
    }

    if (pedido.versao === undefined) {
      setErroEdicao('A API ainda não devolve a versão deste pedido.');
      return;
    }

    setAGuardarEdicao(true);

    try {
      const resposta = await fetch(`http://localhost:5001/api/pedidos/${pedido.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        titulo: novoTitulo,
        categoria: String(campos.get('novaCategoria') ?? ''),
        descricao: String(campos.get('novaDescricao') ?? '').trim(),
        etiquetas: String(campos.get('novasEtiquetas') ?? '')
          .split('\n')
          .map((etiqueta) => etiqueta.trim())
          .filter(Boolean),
        versao: pedido.versao,
      }),
      });

      if (!resposta.ok) {
        const dados = await resposta.json().catch(() => null);
        throw new Error(dados?.error || `Erro ao guardar o pedido (${resposta.status}).`);
      }

      const atualizado: Pedido = await resposta.json();
      setPedidos((lista) =>
        lista.map((item) => item.id === atualizado.id ? atualizado : item),
      );
      setPedidoEmEdicao(null);
    } catch (erro) {
      setErroEdicao(erro instanceof Error ? erro.message : 'Erro ao guardar o pedido.');
    } finally {
      setAGuardarEdicao(false);
    }
  }

  const pedidosOrdenados = [...pedidosFiltrados].sort((a, b) => {
    switch (ordenacao) {
      case 'antigos':
        return a.id - b.id;
      case 'votos':
        return (b.votos ?? 0) - (a.votos ?? 0) || b.id - a.id;
      case 'titulo':
        return a.titulo.localeCompare(b.titulo, 'pt-PT', { sensitivity: 'base' });
      default:
        return b.id - a.id;
    }
  });

  // Cálculos para o Dashboard
  const totalPedidos = pedidos.length;
  const emRevisao = pedidos.filter(p => p.estado === 'Em revisão' || !p.estado).length;
  const aprovados = pedidos.filter(p => p.estado === 'Aprovado').length;
  const realizadas = pedidos.filter(p => p.estado === 'Realizado').length;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f1f5f9', fontFamily: 'sans-serif' }}>
      
      {/* BARRA LATERAL (SIDEBAR) */}
      <aside style={{ width: '260px', background: '#ffffff', borderRight: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', padding: '20px 0' }}>
        <div style={{ padding: '0 20px 20px 20px', fontSize: '20px', fontWeight: 'bold', color: '#4f46e5' }}>
          Feature Request
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '0 10px' }}>
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'submeter', label: 'Submeter Pedidos', icon: PlusCircle },
            { id: 'lista', label: 'Lista de Pedidos', icon: ListOrdered },
            { id: 'detalhe', label: 'Detalhe do Pedido', icon: FileText },
            { id: 'priorizacao', label: 'Priorização PO', icon: SlidersHorizontal },
            { id: 'backlog', label: 'Backlog e Sprints', icon: Kanban },
            { id: 'roadmap', label: 'Roadmap Visual', icon: Map },
            { id: 'gerador', label: 'Gerador IA', icon: Sparkles },
            { id: 'metricas', label: 'Métricas', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            const ativo = paginaAtiva === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPaginaAtiva(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: ativo ? '#3b82f6' : 'transparent',
                  color: ativo ? '#ffffff' : '#64748b',
                  fontWeight: ativo ? 'bold' : 'normal',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: '14px',
                  transition: 'background 0.2s'
                }}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        
        {/* HEADER SUPERIOR */}
        <header style={{ height: '70px', background: '#ffffff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', padding: '0 30px', gap: '20px' }}>
          <Bell size={20} color="#64748b" style={{ cursor: 'pointer' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e293b', fontWeight: '500' }}>
            <User size={20} />
            Utilizador
          </div>
        </header>

        {/* CORPO DA PÁGINA */}
        <main style={{ padding: '30px' }}>

          {/* 1. DASHBOARD */}
          {paginaAtiva === 'dashboard' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
                <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#1e293b' }}>{totalPedidos}</div>
                  <div style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>Total</div>
                </div>
                <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#2563eb' }}>{emRevisao}</div>
                  <div style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>Em revisão</div>
                </div>
                <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#16a34a' }}>{aprovados}</div>
                  <div style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>Aprovado</div>
                </div>
                <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#9333ea' }}>{realizadas}</div>
                  <div style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>Realizadas</div>
                </div>
              </div>

              <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#1e293b' }}>Últimos Pedidos:</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '14px' }}>
                      <th style={{ paddingBottom: '10px' }}>Título</th>
                      <th style={{ paddingBottom: '10px' }}>Submetido por</th>
                      <th style={{ paddingBottom: '10px' }}>Status</th>
                      <th style={{ paddingBottom: '10px' }}>Votos</th>
                      <th style={{ paddingBottom: '10px' }}>Acção</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pedidos.slice(0, 5).map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '14px' }}>
                        <td style={{ padding: '12px 0', color: '#1e293b', fontWeight: '500' }}>{p.titulo}</td>
                        <td style={{ padding: '12px 0', color: '#64748b' }}>{p.submetido_por}</td>
                        <td style={{ padding: '12px 0' }}>
                          <span style={{ background: '#dcfce7', color: '#16a34a', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                            {p.estado || 'Em revisão'}
                          </span>
                        </td>
                        <td style={{ padding: '12px 0', color: '#1e293b', fontWeight: 'bold' }}>{p.votos}</td>
                        <td style={{ padding: '12px 0' }}>
                          <button onClick={() => setPaginaAtiva('lista')} style={{ background: '#3b82f6', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. SUBMETER PEDIDOS */}
          {paginaAtiva === 'submeter' && (
            <div style={{ background: '#fff', padding: '30px', borderRadius: '12px', maxWidth: '800px', margin: '0 auto', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h2 style={{ marginTop: 0, color: '#1e293b', marginBottom: '20px' }}>Formulario de submissão do Pedido</h2>
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>Título:</label>
                  <input
                    type="text"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#1e293b', fontSize: '14px' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>Categoría:</label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#1e293b', fontSize: '14px' }}
                  >
                    <option value="Funcionalidade">Funcionalidade</option>
                    <option value="UI/UX">UI/UX</option>
                    <option value="Melhoria">Melhoria</option>
                    <option value="Correção de Erro">Correção de Erro</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>Descrição:</label>
                  <textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#1e293b', fontSize: '14px', minHeight: '100px' }}
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="etiquetas"
                    style={{ display: 'block', marginBottom: '6px', color: '#475569' }}
                  >
                    Etiquetas (uma por linha)
                  </label>
                  <textarea
                    id="etiquetas"
                    value={etiquetas}
                    onChange={(e) => setEtiquetas(e.target.value)}
                    placeholder={'Análise\nCSV'}
                    rows={3}
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '12px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      background: '#f8fafc',
                      color: '#1e293b',
                      font: 'inherit',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button type="button" onClick={() => setPaginaAtiva('dashboard')} style={{ background: '#e2e8f0', color: '#475569', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}>
                    Cancelar
                  </button>
                  <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}>
                    Submeter
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 3. LISTA DE PEDIDOS */}
          {paginaAtiva === 'lista' && (
            <div style={{ background: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h2 style={{ marginTop: 0, color: '#1e293b', marginBottom: '20px' }}>Lista de Pedidos</h2>
              
              <div style={{ display: 'flex', gap: '15px', marginBottom: '25px', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', background: '#f1f5f9', padding: '10px 15px', borderRadius: '8px', flex: 1, gap: '10px' }}>
                  <Search size={18} color="#64748b" />
                  <input
                    type="text"
                    placeholder="Pesquisar pedidos..."
                    value={pesquisa}
                    onChange={(e) => setPesquisa(e.target.value)}
                    style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '14px', color: '#1e293b' }}
                  />
                </div>
                <label className="filtro-categoria">
                  <span>Categoria</span>
                  <select
                    value={filtroCategoria}
                    onChange={(e) => setFiltroCategoria(e.target.value)}
                  >
                    <option value="">Todas</option>
                    {categoriasDisponiveis.map((categoria) => (
                      <option key={categoria} value={categoria}>
                        {categoria}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="filtro-categoria">
                  <ArrowUpDown size={16} aria-hidden="true" />
                  <span>Ordenar</span>
                  <select
                    value={ordenacao}
                    onChange={(e) => setOrdenacao(e.target.value)}
                  >
                    <option value="recentes">Mais recentes</option>
                    <option value="antigos">Mais antigos</option>
                    <option value="votos">Mais votados</option>
                    <option value="titulo">Título (A–Z)</option>
                  </select>
                </label>
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#3b82f6', color: '#fff', borderRadius: '8px' }}>
                    <th style={{ padding: '12px 20px', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px' }}>Votos</th>
                    <th style={{ padding: '12px 20px' }}>Título do Pedido</th>
                    <th style={{ padding: '12px 20px' }}>Categoría</th>
                    <th style={{ padding: '12px 20px' }}>Estado</th>
                    <th style={{ padding: '12px 20px', borderTopRightRadius: '8px', borderBottomRightRadius: '8px' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidosOrdenados.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '14px' }}>
                      <td style={{ padding: '16px 20px', fontWeight: 'bold', color: '#1e293b' }}>{p.votos}</td>
                      <td style={{ padding: '16px 20px', fontWeight: '500', color: '#1e293b' }}>{p.titulo}</td>
                      <td style={{ padding: '16px 20px', color: '#64748b' }}>{p.categoria}</td>
                      <td style={{ padding: '16px 20px' }}>
                        <span style={{ background: '#dcfce7', color: '#16a34a', padding: '6px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                          {p.estado || 'Aprovado'}
                        </span>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setPedidoSelecionadoId(p.id);
                            setPaginaAtiva('detalhe');
                          }}
                          style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            cursor: 'pointer',
                          }}
                        >
                          Ver detalhe
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {paginaAtiva === 'detalhe' && (
  <section className="detalhe-pedido">
    <button
      type="button"
      className="detalhe-voltar"
      onClick={() => setPaginaAtiva('lista')}
    >
      <span aria-hidden="true">←</span> Voltar à lista
    </button>

    {pedidoSelecionado ? (
      <>
        <header className="detalhe-cabecalho">
          <h2>{pedidoSelecionado.titulo}</h2>
          <span className="detalhe-estado">
            {pedidoSelecionado.estado || 'Em revisão'}
          </span>
        </header>

        <dl className="detalhe-info">
          <div>
            <dt>Categoria</dt>
            <dd>{pedidoSelecionado.categoria}</dd>
          </div>
          <div>
            <dt>Votos</dt>
            <dd>{pedidoSelecionado.votos ?? 0}</dd>
          </div>
        </dl>

        <section className="detalhe-descricao">
          <h3>Descrição</h3>
          <p>{pedidoSelecionado.descricao}</p>
        </section>
        {pedidoSelecionado.etiquetas?.length ? (
          <section className="detalhe-etiquetas">
            <h3>Etiquetas</h3>
            <ul>
              {pedidoSelecionado.etiquetas.map((etiqueta) => (
                <li key={etiqueta}>{etiqueta}</li>
              ))}
            </ul>
          </section>
        ) : null}
        <div style={{ marginTop: '24px' }}>
          {pedidoEmEdicao?.id === pedidoSelecionado.id ? (
            <form className="edicao-pedido" onSubmit={guardarTitulo}>
              <div className="edicao-campos">
                <label>
                  Título
                  <input
                    name="novoTitulo"
                    defaultValue={pedidoEmEdicao.titulo}
                    maxLength={150}
                    required
                  />
                </label>

                <label>
                  Categoria
                  <select name="novaCategoria" defaultValue={pedidoEmEdicao.categoria}>
                    {[...new Set([
                      pedidoEmEdicao.categoria,
                      'Funcionalidade',
                      'UI/UX',
                      'Melhoria',
                      'Correção de Erro',
                    ])].map((categoria) => (
                      <option key={categoria} value={categoria}>{categoria}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Descrição
                <textarea
                  name="novaDescricao"
                  defaultValue={pedidoEmEdicao.descricao}
                  rows={4}
                  required
                />
              </label>

              <label>
                Etiquetas (uma por linha)
                <textarea
                  name="novasEtiquetas"
                  defaultValue={(pedidoEmEdicao.etiquetas ?? []).join('\n')}
                  rows={3}
                />
              </label>

              {erroEdicao && <p className="edicao-erro" role="alert">{erroEdicao}</p>}

              <div className="edicao-acoes">
                <button
                  type="button"
                  disabled={aGuardarEdicao}
                  onClick={() => setPedidoEmEdicao(null)}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={aGuardarEdicao}>
                  {aGuardarEdicao ? 'A guardar…' : 'Guardar alterações'}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              className="detalhe-voltar"
              onClick={() => {
                setErroEdicao('');
                setPedidoEmEdicao(pedidoSelecionado);
              }}
            >
              Editar
            </button>
          )}
        </div>
        <HistoricoPedido
          key={`${pedidoSelecionado.id}-${pedidoSelecionado.versao}`}
          pedidoId={pedidoSelecionado.id}
        />
      </>
    ) : (
      <p>Escolhe um pedido na lista para ver os detalhes.</p>
    )}
  </section>
)}


          {/* BACKLOG */}
          {paginaAtiva === 'backlog' && <Backlog />}

          {/* PRIORIZAÇÃO */}
          {paginaAtiva === 'priorizacao' && <Priorizacao />}

          {/* ROADMAP */}
          {paginaAtiva === 'roadmap' && <Roadmap />}

          {/* GERADOR IA */}
          {paginaAtiva === 'gerador' && <Gerador />}

          {/* MÉTRICAS */}
          {paginaAtiva === 'metricas' && <Metricas />}
        </main>
      </div>
    </div>
  );
}