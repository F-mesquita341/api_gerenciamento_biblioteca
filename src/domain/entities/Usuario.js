const { ValidationError } = require('../errors');

const TipoUsuario = Object.freeze({
  ALUNO: 'ALUNO',
  PROFESSOR: 'PROFESSOR',
});

/**
 * Entidade de domínio Usuário (DDD).
 * O tipo (ALUNO/PROFESSOR) define o prazo de devolução via Strategy.
 */
class Usuario {
  constructor({ id, nome, matricula, email, tipo }) {
    if (!nome || !nome.trim()) throw new ValidationError('Nome é obrigatório');
    if (!matricula || !matricula.trim()) throw new ValidationError('Matrícula é obrigatória');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError('E-mail inválido');
    }
    if (!Object.values(TipoUsuario).includes(tipo)) {
      throw new ValidationError(
        `Tipo de usuário inválido. Use: ${Object.values(TipoUsuario).join(', ')}`,
      );
    }

    this.id = id;
    this.nome = nome.trim();
    this.matricula = matricula.trim();
    this.email = email.trim().toLowerCase();
    this.tipo = tipo;
  }

  isProfessor() {
    return this.tipo === TipoUsuario.PROFESSOR;
  }
}

module.exports = Usuario;
module.exports.TipoUsuario = TipoUsuario;
