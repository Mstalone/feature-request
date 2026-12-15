
import { useState } from 'react';
import HistoricoPedido from '../Funcionalidades/Historico/HistoricoPedido';
import type { Pedido } from '../interfaces';

interface DetalhePedidoProps {
  pedido: Pedido | undefined;
  pedidoEmEdicao: Pedido | null;
  setPedidoEmEdicao: (pedido: Pedido | null) => void;
  erroEdicao: string;
  aGuardarEdicao: boolean;
  onVoltar: () => void;
  onGuardar: (evento: React.FormEvent<HTMLFormElement>) => void;
  onEditar: (pedido: Pedido) => void;
  aoVotar: (id: number) => Promise<void>;
}

export default function DetalhePedido({
  pedido,
  pedidoEmEdicao,
  setPedidoEmEdicao,
  erroEdicao,
  aGuardarEdicao,
  onVoltar,
  onGuardar,
  onEditar,
  aoVotar,
}: DetalhePedidoProps) {
  const [aVotar, setAVotar] = useState(false);
  const [erroVoto, setErroVoto] = useState('');

  const handleVotar = async () => {
    if (!pedido || aVotar) return;

    setAVotar(true);
    setErroVoto('');

    try {
      await aoVotar(pedido.id);
    } catch (error) {
      setErroVoto(
        error instanceof Error
          ? error.message
          : 'Não foi possível votar.',
      );
    } finally {
      setAVotar(false);
    }
  };

  return (
    <section className="detalhe-pedido">
      <button
        type="button"
        className="detalhe-voltar"
        onClick={onVoltar}
      >
        <span aria-hidden="true">←</span> Voltar à lista
      </button>

      {pedido ? (
        <>
          <header className="detalhe-cabecalho">
            <h2>{pedido.titulo}</h2>
            <span className="detalhe-estado">
              {pedido.estado || 'Em revisão'}
            </span>
          </header>

          <dl className="detalhe-info">
            <div>
              <dt>Categoria</dt>
              <dd>{pedido.categoria}</dd>
            </div>

            <div>
              <dt>Votos</dt>
              <dd>
                {pedido.votos ?? 0}

                <button
                  type="button"
                  onClick={handleVotar}
                  disabled={aVotar}
                  style={{
                    marginLeft: '12px',
                    padding: '5px 10px',
                    border: '1px solid #bfdbfe',
                    borderRadius: '6px',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    cursor: aVotar ? 'wait' : 'pointer',
                    opacity: aVotar ? 0.6 : 1,
                  }}
                >
                  {aVotar ? 'A votar...' : 'Votar'}
                </button>

                {erroVoto && (
                  <p
                    style={{ color: '#dc2626', fontSize: '12px' }}
                    role="alert"
                  >
                    {erroVoto}
                  </p>
                )}
              </dd>
            </div>
          </dl>

          <section className="detalhe-descricao">
            <h3>Descrição</h3>
            <p>{pedido.descricao}</p>
          </section>

          {pedido.etiquetas?.length ? (
            <section className="detalhe-etiquetas">
              <h3>Etiquetas</h3>
              <ul>
                {pedido.etiquetas.map((etiqueta) => (
                  <li key={etiqueta}>{etiqueta}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <div style={{ marginTop: '24px' }}>
            {pedidoEmEdicao?.id === pedido.id ? (
              <form className="edicao-pedido" onSubmit={onGuardar}>
                <div className="edicao-campos">
                  <label>
                    título
                    <input
                      name="novoTitulo"
                      defaultValue={pedidoEmEdicao.titulo}
                      maxLength={150}
                      required
                    />
                  </label>

                  <label>
                    Categoria
                    <select
                      name="novaCategoria"
                      defaultValue={pedidoEmEdicao.categoria}
                    >
                      {[...new Set([
                        pedidoEmEdicao.categoria,
                        'Funcionalidade',
                        'UI/UX',
                        'Melhoria',
                        'Correção de Erro',
                      ])].map((categoria) => (
                        <option key={categoria} value={categoria}>
                          {categoria}
                        </option>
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

                {erroEdicao && (
                  <p className="edicao-erro" role="alert">
                    {erroEdicao}
                  </p>
                )}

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
                onClick={() => onEditar(pedido)}
              >
                Editar
              </button>
            )}
          </div>

          <HistoricoPedido
            key={`${pedido.id}-${pedido.versao}`}
            pedidoId={pedido.id}
          />
        </>
      ) : (
        <p>Escolhe um pedido na lista para ver os detalhes.</p>
      )}
    </section>
  );
}
