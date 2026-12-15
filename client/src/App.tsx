import {
  BarChart3,
  Bell,
  FileText,
  Kanban,
  LayoutDashboard,
  ListOrdered,
  Map,
  PlusCircle,
  SlidersHorizontal,
  Sparkles,
  User
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Backlog from './Funcionalidades/Backlog/Backlog';
import Priorizacao from './Funcionalidades/Priorizacao/Priorizacao';
import Roadmap from './Funcionalidades/Roadmap/Roadmap';
import Gerador from './Funcionalidades/Gerador/Gerador';
import Metricas from './Funcionalidades/Metricas/Metricas';
import type { Pedido } from './interfaces';
import {
  obterPedidos,
  criarPedido,
  atualizarPedido,
  votarPedido,
} from './Servicos/Pedidos';
import Dashboard from './Componentes/Dashboard';
import FormularioPedido from './Componentes/FormularioPedido';
import ListaPedidos from './Componentes/ListaPedidos';
import DetalhePedido from './Componentes/DetalhePedido';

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
        const data = await obterPedidos();
        setPedidos(data);
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
    }
  };
    const handleVotar = async (id: number) => {
      const resultado = await votarPedido(id);

      setPedidos((lista) =>
        lista.map((pedido) =>
          pedido.id === id
          ? { ...pedido, votos: resultado.votos }
          : pedido,
        ),
      );
    };

  useEffect(() => {
    const controller = new AbortController();

    obterPedidos(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setPedidos(data);
        }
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
      await criarPedido({
        titulo,
        categoria,
        descricao,
        etiquetas: etiquetas
          .split('\n')
          .map((etiqueta) => etiqueta.trim())
          .filter(Boolean),
        submetido_por: autor,
      });

      setTitulo('');
      setDescricao('');
      fetchPedidos();
      setPaginaAtiva('lista');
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
      const atualizado = await atualizarPedido(pedido.id, {
        titulo: novoTitulo,
        categoria: String(campos.get('novaCategoria') ?? ''),
        descricao: String(campos.get('novaDescricao') ?? '').trim(),
        etiquetas: String(campos.get('novasEtiquetas') ?? '')
          .split('\n')
          .map((etiqueta) => etiqueta.trim())
          .filter(Boolean),
        versao: pedido.versao,
      });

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
            <Dashboard
              pedidos={pedidos}
              aoVerLista={() => setPaginaAtiva('lista')}
            />
          )}

          {/* 2. SUBMETER PEDIDOS */}
          {paginaAtiva === 'submeter' && (
            <FormularioPedido
              titulo={titulo}
              setTitulo={setTitulo}
              categoria={categoria}
              setCategoria={setCategoria}
              descricao={descricao}
              setDescricao={setDescricao}
              etiquetas={etiquetas}
              setEtiquetas={setEtiquetas}
              onSubmit={handleSubmit}
              onCancel={() => setPaginaAtiva('dashboard')}
            />
          )}
          {/* 3. LISTA DE PEDIDOS */}
          {paginaAtiva === 'lista' && (
            <ListaPedidos
              pedidos={pedidosOrdenados}
              categoriasDisponiveis={categoriasDisponiveis}
              pesquisa={pesquisa}
              setPesquisa={setPesquisa}
              filtroCategoria={filtroCategoria}
              setFiltroCategoria={setFiltroCategoria}
              ordenacao={ordenacao}
              setOrdenacao={setOrdenacao}
              aoVotar={handleVotar}
              aoVerDetalhe={(id) => {
                setPedidoSelecionadoId(id);
                setPaginaAtiva('detalhe');
              }}
            />
          )}
          {paginaAtiva === 'detalhe' && (
          <DetalhePedido
            pedido={pedidoSelecionado}
            pedidoEmEdicao={pedidoEmEdicao}
            setPedidoEmEdicao={setPedidoEmEdicao}
            erroEdicao={erroEdicao}
            aGuardarEdicao={aGuardarEdicao}
            onVoltar={() => setPaginaAtiva('lista')}
            onGuardar={guardarTitulo}
            onEditar={(pedido) => {
              setErroEdicao('');
              setPedidoEmEdicao(pedido);
            }}
            aoVotar={handleVotar}
          />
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
