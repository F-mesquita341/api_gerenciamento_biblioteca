/** Retorna uma nova data somando `dias` à data informada (não altera a original). */
function adicionarDias(data, dias) {
  const resultado = new Date(data);
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}

module.exports = { adicionarDias };
