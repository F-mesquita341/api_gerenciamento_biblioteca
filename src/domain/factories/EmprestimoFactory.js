const Emprestimo = require('../entities/Emprestimo');
const { TipoUsuario } = require('../entities/Usuario');
const PrazoAlunoStrategy = require('../strategies/PrazoAlunoStrategy');
const PrazoProfessorStrategy = require('../strategies/PrazoProfessorStrategy');
const { ValidationError } = require('../errors');

/**
 * Padrão: Factory Method (GoF) + Creator (GRASP).
 *
 * Problema: criar um empréstimo exige escolher a regra de prazo correta para o tipo
 * do usuário (aluno x professor). Se cada caso de uso fizesse essa escolha, a lógica
 * ficaria espalhada e duplicada.
 * Solução: o método fábrica `criar()` centraliza a construção de empréstimos. Ele
 * seleciona a Strategy de prazo conforme o tipo do usuário e devolve um Emprestimo
 * já com a data de devolução prevista calculada. Quem chama não sabe (nem precisa
 * saber) qual estratégia foi usada.
 *
 * As estratégias são recebidas no construtor (injeção de dependência), então um novo
 * tipo de usuário pode ser suportado sem alterar esta classe.
 */
class EmprestimoFactory {
  constructor(
    estrategias = {
      [TipoUsuario.ALUNO]: new PrazoAlunoStrategy(),
      [TipoUsuario.PROFESSOR]: new PrazoProfessorStrategy(),
    },
  ) {
    this.estrategias = estrategias;
  }

  obterEstrategia(tipoUsuario) {
    const estrategia = this.estrategias[tipoUsuario];
    if (!estrategia) {
      throw new ValidationError(`Não há regra de prazo para o tipo de usuário "${tipoUsuario}"`);
    }
    return estrategia;
  }

  /** Factory Method: cria um Emprestimo adequado ao tipo do usuário. */
  criar({ usuario, livro, dataEmprestimo = new Date() }) {
    const estrategia = this.obterEstrategia(usuario.tipo);
    return new Emprestimo({
      livroId: livro.id,
      usuarioId: usuario.id,
      dataEmprestimo,
      dataDevolucaoPrevista: estrategia.calcularDataDevolucao(dataEmprestimo),
    });
  }
}

module.exports = EmprestimoFactory;
