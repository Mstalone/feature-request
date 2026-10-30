import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  ListOrdered, 
  FileText, 
  SlidersHorizontal, 
  Kanban, 
  Map, 
  Sparkles, 
  BarChart3, 
  Bell, 
  User, 
  Search,
  Filter,
  ArrowUpDown
} from 'lucide-react';

interface Pedido {
  id: number;
  titulo: string;
  categoria: string;
  descricao: string;
  estado: string;
  votos: number;
  submetido_por: string;
}

export default function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('dashboard');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  
  // Estados do formulário
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('Funcionalidade');
  const [descricao, setDescricao] = useState('');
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
    fetchPedidos();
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
                  <input type="text" placeholder="Pesquisar pedidos..." style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '14px', color: '#1e293b' }} />
                </div>
                <button style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', color: '#475569' }}>
                  <Filter size={16} /> Categoría
                </button>
                <button style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', color: '#475569' }}>
                  <ArrowUpDown size={16} /> Ordenar
                </button>
                <button onClick={() => setPaginaAtiva('submeter')} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', color: '#2563eb', fontWeight: 'bold' }}>
                  + Novo Pedido
                </button>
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
                  {pedidos.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '14px' }}>
                      <td style={{ padding: '16px 20px', fontWeight: 'bold', color: '#1e293b' }}>{p.votos}</td>
                      <td style={{ padding: '16px 20px', fontWeight: '500', color: '#1e293b' }}>{p.titulo}</td>
                      <td style={{ padding: '16px 20px', color: '#64748b' }}>{p.categoria}</td>
                      <td style={{ padding: '16px 20px' }}>
                        <span style={{ background: '#dcfce7', color: '#16a34a', padding: '6px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                          {p.estado || 'Aprovado'}
                        </span>
                      </td>
                      <td style={{ padding: '16px 20px', color: '#2563eb', cursor: 'pointer', fontWeight: '500' }}>
                        Ver Detalhe
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* OUTRAS PÁGINAS DO MENU */}
          {['detalhe', 'priorizacao', 'backlog', 'roadmap', 'gerador', 'metricas'].includes(paginaAtiva) && (
            <div style={{ background: '#fff', padding: '40px', borderRadius: '12px', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h2 style={{ color: '#1e293b', textTransform: 'capitalize' }}>{paginaAtiva.replace('-', ' ')}</h2>
              <p style={{ color: '#64748b' }}>Módulo em desenvolvimento conforme o planeamento do projeto.</p>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}