import cors from 'cors';
import express from 'express';
import type { ErrorRequestHandler } from 'express';
import router from './Routes/routes';

const app = express();

app.use(cors({
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
}));

app.use(express.json());
app.use('/api', router);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'Servidor a funcionar com sucesso!' });
});

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'O corpo do pedido tem de ser JSON válido.' });
    return;
  }

  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'O pedido excede o tamanho permitido.' });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Erro interno no servidor.' });
};

app.use(handleError);

export default app;