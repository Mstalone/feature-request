
import { useState } from 'react';

interface Proposta {
  titulo: string;
  categoria: string;
  descricao: string;
}

export default function Gerador() {
  const [ideia, setIdeia] = useState('');
  const [proposta, setProposta] = useState<Proposta | null>(null);
  const [aGerar, setAGerar] = useState(false);
  const [erro, setErro] = useState('');

  const gerarProposta = async () => {
    setErro('');
    setProposta(null);

    if (!ideia.trim()) {
      setErro('Escreve primeiro uma ideia.');
      return;
    }

    setAGerar(true);

    try {
      const resposta = await fetch('http://localhost:5001/api/gerador-ia', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ideia })
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.error || 'Não foi possível gerar a proposta.');
      }

      setProposta(dados);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Ocorreu um erro.');
    } finally {
      setAGerar(false);
    }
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
        Gerador IA
      </h2>

      <p style={{ color: '#64748b' }}>
        Transforma uma ideia numa proposta de funcionalidade com a ajuda da Inteligência Artificial.
      </p>

      <div style={{ marginTop: '25px', maxWidth: '700px' }}>
        <label
          style={{
            display: 'block',
            color: '#475569',
            fontSize: '14px',
            fontWeight: 500,
            marginBottom: '6px',
          }}
        >
          Descreve a tua ideia:
        </label>

        <textarea
          value={ideia}
          onChange={(e) => setIdeia(e.target.value)}
          placeholder="Exemplo: Gostava de receber notificações quando alguém comenta um pedido..."
          maxLength={2000}
          rows={5}
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            padding: '12px',
            borderRadius: '8px',
            background: '#f8fafc',
            color: '#1e293b',
            border: '1px solid #cbd5e1',
            fontSize: '14px',
            resize: 'vertical',
          }}
        />

        <p style={{ color: '#64748b', fontSize: '12px' }}>
          {ideia.length}/2000 caracteres
        </p>

        <button
          onClick={gerarProposta}
          disabled={aGerar}
          style={{
            padding: '10px 24px',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            cursor: aGerar ? 'wait' : 'pointer',
            fontWeight: 500,
            opacity: aGerar ? 0.7 : 1,
          }}
        >
          {aGerar ? 'A gerar proposta...' : 'Gerar proposta'}
        </button>

        {erro && (
          <p style={{ color: '#dc2626', marginTop: '15px' }}>
            {erro}
          </p>
        )}

        {proposta && (
          <div
            style={{
              marginTop: '25px',
              padding: '24px',
              background: '#fff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
            }}
          >
            <h3 style={{ color: '#1e293b', marginTop: 0 }}>
              Proposta gerada
            </h3>

            <p style={{ color: '#475569' }}>
              <strong>Título:</strong> {proposta.titulo}
            </p>

            <p style={{ color: '#475569' }}>
              <strong>Categoria:</strong> {proposta.categoria}
            </p>

            <p style={{ color: '#475569' }}>
              <strong>Descrição:</strong>
            </p>

            <p style={{ color: '#475569', lineHeight: 1.5 }}>
              {proposta.descricao}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
