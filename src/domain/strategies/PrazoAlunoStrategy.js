const PrazoDevolucaoStrategy = require('./PrazoDevolucaoStrategy');

/** Padrão: Strategy (GoF) — estratégia concreta: alunos têm 7 dias. */
class PrazoAlunoStrategy extends PrazoDevolucaoStrategy {
  get dias() {
    return 7;
  }
}

module.exports = PrazoAlunoStrategy;
