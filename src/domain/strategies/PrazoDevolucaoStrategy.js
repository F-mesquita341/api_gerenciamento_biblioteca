const { adicionarDias } = require('../../utils/datas');

/**
 * Padrão: Strategy (GoF) — interface/estratégia base.
 *
 * Problema: o prazo de devolução varia conforme o tipo de usuário. Sem Strategy,
 * o cálculo viraria um if/else crescente dentro do caso de uso.
 * Solução: cada tipo de usuário tem sua própria estratégia de prazo. Para criar um
 * novo tipo (ex: servidor), basta criar uma nova subclasse — o código existente
 * não precisa ser modificado (Open/Closed Principle).
 */
class PrazoDevolucaoStrategy {
  /** Quantidade de dias de empréstimo. Subclasses devem sobrescrever. */
  get dias() {
    throw new Error('Subclasses de PrazoDevolucaoStrategy devem implementar "dias"');
  }

  calcularDataDevolucao(dataEmprestimo) {
    return adicionarDias(dataEmprestimo, this.dias);
  }
}

module.exports = PrazoDevolucaoStrategy;
