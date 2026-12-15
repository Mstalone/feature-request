import { useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import type { Pedido } from '../interfaces';

interface ListaPedidosProps {
  pedidos: Pedido[];
  categoriasDisponiveis: string[];
  pesquisa: string;
  setPesquisa: (valor: string) => void;
  filtroCategoria: string;
  setFiltroCategoria: (valor: string) => void;
  ordenacao: string;
  setOrdenacao: (valor: string) => void;
  aoVerDetalhe: (id: number) => void;
  aoVotar: (id: number) => Promise<void>;
}

export default function ListaPedidos({
  pedidos,
  categoriasDisponiveis,
  pesquisa,
  setPesquisa,
  filtroCategoria,
  setFiltroCategoria,
  ordenacao,
  setOrdenacao,
  aoVerDetalhe,
  aoVotar,
}: ListaPedidosProps) {
    const [pedidoEmVotacao, setPedidoEmVotacao] = useState<number | null>(null);
    const [erros, setErros] = useState<Record<number, string>>({});

    const handleVotar = async (id: number) => {
        setPedidoEmVotacao(id);
        setErros((atuais) => ({ ...atuais, [id]: '' }));

        try {
            await aoVotar(id);
        } catch (error) {
            setErros((atuais) => ({
                ...atuais,
                [id]: error instanceof Error
                ? error.message
                : 'Não foi possível votar.',
            }));
        } finally {
            setPedidoEmVotacao(null);
        }
    };  
  return (
    <div style={{ background: '#fff', padding: '30px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <h2 style={{ marginTop: 0, color: '#1e293b', marginBottom: '20px' }}>
        Lista de Pedidos
      </h2>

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
            <option value="titulo">título (A–Z)</option>
          </select>
        </label>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr style={{ background: '#3b82f6', color: '#fff', borderRadius: '8px' }}>
            <th style={{ padding: '12px 20px', borderTopLeftRadius: '8px', borderBottomLeftRadius: '8px' }}>Votos</th>
            <th style={{ padding: '12px 20px' }}>título do Pedido</th>
            <th style={{ padding: '12px 20px' }}>Categoria</th>
            <th style={{ padding: '12px 20px' }}>Estado</th>
            <th style={{ padding: '12px 20px', borderTopRightRadius: '8px', borderBottomRightRadius: '8px' }}>Ações</th>
          </tr>
        </thead>

        <tbody>
          {pedidos.map((p) => (
            <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9', fontSize: '14px' }}>
              <td style={{ padding: '16px 20px', color: '#1e293b' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <strong>{p.votos ?? 0}</strong>

                    <button
                        type="button"
                        onClick={() => handleVotar(p.id)}
                        disabled={pedidoEmVotacao === p.id}
                        style={{
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            borderRadius: '6px',
                            padding: '5px 10px',
                            cursor: pedidoEmVotacao === p.id ? 'wait' : 'pointer',
                            opacity: pedidoEmVotacao === p.id ? 0.6 : 1,
                        }}
                    >
                        {pedidoEmVotacao === p.id ? 'A votar...' : 'Votar'}
                    </button>
                </div>

                {erros[p.id] && (
                    <p style={{ color: '#dc2626', fontSize: '12px', margin: '5px 0 0' }}>
                        {erros[p.id]}
                    </p>
                )}
              </td>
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
                  onClick={() => aoVerDetalhe(p.id)}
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
  );
}
