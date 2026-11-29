export const schema = `
  CREATE TABLE IF NOT EXISTS pedidos (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    categoria VARCHAR(50) NOT NULL,
    descricao TEXT NOT NULL,
    estado VARCHAR(30) DEFAULT 'Em revisão',
    votos INT DEFAULT 0,
    submetido_por VARCHAR(100) DEFAULT 'Utilizador'
  );

  ALTER TABLE pedidos
    ADD COLUMN IF NOT EXISTS etiquetas TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS versao INTEGER NOT NULL DEFAULT 1;

  CREATE TABLE IF NOT EXISTS pedido_versoes (
    pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    versao INTEGER NOT NULL,
    titulo VARCHAR(150) NOT NULL,
    categoria VARCHAR(50) NOT NULL,
    descricao TEXT NOT NULL,
    etiquetas TEXT[] NOT NULL,
    arquivada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (pedido_id, versao)
  );
`;