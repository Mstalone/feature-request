import type { Pool } from 'pg';

interface ConteudoPedido {
    titulo: string;
    categoria: string;
    descricao: string;
    etiquetas: string[];
}

export interface Pedido extends ConteudoPedido {
  id: number;
  estado: string | null;
  votos: number | null;
  submetido_por: string | null;
  versao: number;
}

export function lerConteudo(body: unknown): ConteudoPedido | string {
    if (!body || typeof body !== 'object') {
        return 'Preenche todos os campos obrigatórios.';
    }

    const { titulo, categoria, descricao, etiquetas = [] } = body as Record<string, unknown>;

    if (typeof titulo !== 'string' || !titulo.trim() || [...titulo.trim()].length > 150 || titulo.includes('\0')) {
        return 'O título é obrigatório e pode ter até 150 caracteres.';
    }

    if (typeof categoria !== 'string' || !categoria.trim() || [...categoria.trim()].length > 50 || categoria.includes('\0')) {
        return 'A categoria é obrigatória e pode ter até 50 caracteres.';
    }

    if (typeof descricao !== 'string' || !descricao.trim() || descricao.includes('\0')) {
        return 'A descrição é obrigatória.';
    }

    if (!Array.isArray(etiquetas) || etiquetas.some(
        (etiqueta) => typeof etiqueta !== 'string' || !etiqueta.trim()
        || [...etiqueta.trim()].length > 30 || etiqueta.includes('\0'),
    )) {
        return 'Cada etiqueta pode ter entre 1 e 30 caracteres.';
    }

    const etiquetasUnicas = new Map<string, string>();
    for (const etiqueta of etiquetas as string[]) {
        const valor = etiqueta.trim();
        const chave = valor.toLocaleLowerCase('pt-PT');
        if (!etiquetasUnicas.has(chave)) etiquetasUnicas.set(chave, valor);
    }

    if (etiquetasUnicas.size > 10) {
        return 'Podes adicionar até 10 etiquetas.';
    }

    return {
        titulo: titulo.trim(),
        categoria: categoria.trim(),
        descricao: descricao.trim(),
        etiquetas: [...etiquetasUnicas.values()],
    };
    }

export async function atualizarPedido(pool: Pool, id: number, versao: number, conteudo: ConteudoPedido) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const { rows: [atual] } = await client.query<Pedido>(
        'SELECT * FROM pedidos WHERE id = $1 FOR UPDATE', [id],
        );

        if (!atual || atual.versao !== versao) {
        await client.query('ROLLBACK');
        return atual ? { status: 'conflito' as const } : { status: 'inexistente' as const };
        }

        const mudou = atual.titulo !== conteudo.titulo
        || atual.categoria !== conteudo.categoria
        || atual.descricao !== conteudo.descricao
        || atual.etiquetas.length !== conteudo.etiquetas.length
        || atual.etiquetas.some((etiqueta, index) => etiqueta !== conteudo.etiquetas[index]);

        let pedido = atual;

        if (mudou) {
        await client.query(`
            INSERT INTO pedido_versoes (pedido_id, versao, titulo, categoria, descricao, etiquetas)
            VALUES ($1, $2, $3, $4, $5, $6)
        `, [id, atual.versao, atual.titulo, atual.categoria, atual.descricao, atual.etiquetas]);

        const { rows } = await client.query<Pedido>(`
            UPDATE pedidos
            SET titulo = $2, categoria = $3, descricao = $4, etiquetas = $5, versao = versao + 1
            WHERE id = $1 RETURNING *
        `, [id, conteudo.titulo, conteudo.categoria, conteudo.descricao, conteudo.etiquetas]);

        if (!rows[0]) throw new Error('O pedido bloqueado não foi atualizado.');
        pedido = rows[0];
        }

        await client.query('COMMIT');
        return { status: 'atualizado' as const, pedido };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}