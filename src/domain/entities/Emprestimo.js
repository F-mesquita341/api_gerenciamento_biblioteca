const { ValidationError, BusinessRuleError } = require('../errors');

const StatusEmprestimo = Object.freeze({
  ATIVO: 'ATIVO',
  DEVOLVIDO: 'DEVOLVIDO',
  ATRASADO: 'ATRASADO',
});

/**
 * Entidade de domínio Empréstimo (DDD).
 *
 * No banco são persistidos apenas ATIVO e DEVOLVIDO. O status ATRASADO é derivado:
 * um empréstimo ainda não devolvido cuja data prevista já passou. Assim o status
 * nunca fica desatualizado e não é preciso um job para "marcar" atrasos.
 */
class Emprestimo {
  constructor({
    id,
    livroId,
    usuarioId,
    dataEmprestimo = new Date(),
    dataDevolucaoPrevista,
    dataDevolucao = null,
    status = StatusEmprestimo.ATIVO,
  }) {
    if (!livroId) throw new ValidationError('Livro é obrigatório');
    if (!usuarioId) throw new ValidationError('Usuário é obrigatório');
    if (!dataDevolucaoPrevista) {
      throw new ValidationError('Data de devolução prevista é obrigatória');
    }
    if (new Date(dataDevolucaoPrevista) < new Date(dataEmprestimo)) {
      throw new ValidationError('Data de devolução prevista não pode ser anterior ao empréstimo');
    }

    this.id = id;
    this.livroId = livroId;
    this.usuarioId = usuarioId;
    this.dataEmprestimo = new Date(dataEmprestimo);
    this.dataDevolucaoPrevista = new Date(dataDevolucaoPrevista);
    this.dataDevolucao = dataDevolucao ? new Date(dataDevolucao) : null;
    this.statusPersistido =
      status === StatusEmprestimo.DEVOLVIDO ? StatusEmprestimo.DEVOLVIDO : StatusEmprestimo.ATIVO;
  }

  foiDevolvido() {
    return this.statusPersistido === StatusEmprestimo.DEVOLVIDO;
  }

  estaAtrasado(hoje = new Date()) {
    return !this.foiDevolvido() && new Date(hoje) > this.dataDevolucaoPrevista;
  }

  /** Status calculado (ATIVO, ATRASADO ou DEVOLVIDO). */
  statusEm(hoje = new Date()) {
    if (this.foiDevolvido()) return StatusEmprestimo.DEVOLVIDO;
    return this.estaAtrasado(hoje) ? StatusEmprestimo.ATRASADO : StatusEmprestimo.ATIVO;
  }

  get status() {
    return this.statusEm(new Date());
  }

  registrarDevolucao(hoje = new Date()) {
    if (this.foiDevolvido()) {
      throw new BusinessRuleError('Este empréstimo já foi devolvido');
    }
    this.dataDevolucao = new Date(hoje);
    this.statusPersistido = StatusEmprestimo.DEVOLVIDO;
  }

  toJSON() {
    return {
      id: this.id,
      livroId: this.livroId,
      usuarioId: this.usuarioId,
      dataEmprestimo: this.dataEmprestimo,
      dataDevolucaoPrevista: this.dataDevolucaoPrevista,
      dataDevolucao: this.dataDevolucao,
      status: this.status,
    };
  }
}

module.exports = Emprestimo;
module.exports.StatusEmprestimo = StatusEmprestimo;
