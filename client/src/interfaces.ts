export interface Pedido {
  id: number;
  titulo: string;
  categoria: string;
  descricao: string;
  estado: string;
  votos: number;
  submetido_por: string;
  etiquetas?: string[];
  versao?: number;
}

export interface PedidoSprint extends Pedido {
  estado_execucao: string;
}
