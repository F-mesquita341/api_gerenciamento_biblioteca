const { z, textoOpcional, naoVazio } = require('./comuns');
const { TipoUsuario } = require('../../domain/entities/Usuario');
const { StatusEmprestimo } = require('../../domain/entities/Emprestimo');

const tipoUsuario = z.enum([TipoUsuario.ALUNO, TipoUsuario.PROFESSOR]);

const camposUsuario = {
  nome: z.string().trim().min(1),
  matricula: z.string().trim().min(1),
  email: z.string().trim().email(),
  tipo: tipoUsuario,
};

const criarUsuarioSchema = z.object(camposUsuario);

const atualizarUsuarioSchema = naoVazio(z.object(camposUsuario).partial());

const filtrosUsuarioSchema = z.object({
  tipo: tipoUsuario.optional(),
  nome: textoOpcional,
});

const filtrosEmprestimosDoUsuarioSchema = z.object({
  status: z.enum(Object.values(StatusEmprestimo)).optional(),
});

module.exports = {
  criarUsuarioSchema,
  atualizarUsuarioSchema,
  filtrosUsuarioSchema,
  filtrosEmprestimosDoUsuarioSchema,
};
