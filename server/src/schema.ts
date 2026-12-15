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

  CREATE TABLE IF NOT EXISTS sprints (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL,
    CHECK (data_fim >= data_inicio)
  );

  CREATE TABLE IF NOT EXISTS sprint_pedidos (
    pedido_id INTEGER PRIMARY KEY REFERENCES pedidos(id) ON DELETE CASCADE,
    sprint_id INTEGER NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
    estado_execucao VARCHAR(30) NOT NULL DEFAULT 'Por iniciar'
      CHECK (estado_execucao IN ('Por iniciar', 'Em progresso', 'Concluído'))
  );

  CREATE TABLE IF NOT EXISTS pedido_votos (
    pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    utilizador_id UUID NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (pedido_id, utilizador_id)
  );
`;