const { z, idOpcional } = require('./comuns');
const { StatusEmprestimo } = require('../../domain/entities/Emprestimo');

const criarEmprestimoSchema = z.object({
  livroId: z.coerce.number().int().positive(),
  usuarioId: z.coerce.number().int().positive(),
});

const filtrosEmprestimoSchema = z.object({
  status: z.enum(Object.values(StatusEmprestimo)).optional(),
  usuarioId: idOpcional,
  livroId: idOpcional,
});

module.exports = { criarEmprestimoSchema, filtrosEmprestimoSchema };
