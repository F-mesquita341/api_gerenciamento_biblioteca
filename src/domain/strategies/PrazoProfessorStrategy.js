const PrazoDevolucaoStrategy = require('./PrazoDevolucaoStrategy');

/** Padrão: Strategy (GoF) — estratégia concreta: professores têm 14 dias. */
class PrazoProfessorStrategy extends PrazoDevolucaoStrategy {
  get dias() {
    return 14;
  }
}

module.exports = PrazoProfessorStrategy;
