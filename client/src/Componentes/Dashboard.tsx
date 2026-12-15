import type { Pedido } from '../interfaces';

interface DashboardProps {
  pedidos: Pedido[];
  aoVerLista: () => void;
}

export default function Dashboard({ pedidos, aoVerLista }: DashboardProps) {
  const totalPedidos = pedidos.length;
  const emRevisao = pedidos.filter(
    (p) => p.estado === 'Em revisão' || !p.estado,
  ).length;
  const aprovados = pedidos.filter((p) => p.estado === 'Aprovado').length;
  const realizadas = pedidos.filter((p) => p.estado === 'Realizado').length;

  return (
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
              <th style={{ paddingBottom: '10px' }}>título</th>
              <th style={{ paddingBottom: '10px' }}>Submetido por</th>
              <th style={{ paddingBottom: '10px' }}>Status</th>
              <th style={{ paddingBottom: '10px' }}>Votos</th>
              <th style={{ paddingBottom: '10px' }}>Ação</th>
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
                  <button
                    onClick={aoVerLista}
                    style={{ background: '#3b82f6', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
