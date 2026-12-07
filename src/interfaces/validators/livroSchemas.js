const { z, textoOpcional, naoVazio } = require('./comuns');

const camposLivro = {
  titulo: z.string().trim().min(1),
  autor: z.string().trim().min(1),
  isbn: z.string().trim().min(1),
  categoria: z.string().trim().min(1).nullable().optional(),
  quantidadeDisponivel: z.number().int().min(0),
};

const criarLivroSchema = z.object({
  ...camposLivro,
  quantidadeDisponivel: camposLivro.quantidadeDisponivel.default(0),
});

const atualizarLivroSchema = naoVazio(z.object(camposLivro).partial());

const filtrosLivroSchema = z.object({
  categoria: textoOpcional,
  autor: textoOpcional,
  titulo: textoOpcional,
});

module.exports = { criarLivroSchema, atualizarLivroSchema, filtrosLivroSchema };
