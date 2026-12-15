interface FormularioPedidoProps {
  titulo: string;
  setTitulo: (valor: string) => void;
  categoria: string;
  setCategoria: (valor: string) => void;
  descricao: string;
  setDescricao: (valor: string) => void;
  etiquetas: string;
  setEtiquetas: (valor: string) => void;
  onSubmit: (evento: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

export default function FormularioPedido({
  titulo,
  setTitulo,
  categoria,
  setCategoria,
  descricao,
  setDescricao,
  etiquetas,
  setEtiquetas,
  onSubmit,
  onCancel,
}: FormularioPedidoProps) {
  return (
    <div style={{ background: '#fff', padding: '30px', borderRadius: '12px', maxWidth: '800px', margin: '0 auto', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <h2 style={{ marginTop: 0, color: '#1e293b', marginBottom: '20px' }}>
        Formulário de submissão do Pedido
      </h2>

      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>
            título:
          </label>
          <input
            type="text"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#1e293b', fontSize: '14px' }}
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>
            Categoria:
          </label>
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
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: '#475569', marginBottom: '6px' }}>
            Descrição:
          </label>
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
          <button
            type="button"
            onClick={onCancel}
            style={{ background: '#e2e8f0', color: '#475569', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}
          >
            Cancelar
          </button>

          <button
            type="submit"
            style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}
          >
            Submeter
          </button>
        </div>
      </form>
    </div>
  );
}
