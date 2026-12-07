/** Retorna uma cópia do objeto sem as chaves cujo valor é `undefined`. */
function semIndefinidos(objeto = {}) {
  return Object.fromEntries(Object.entries(objeto).filter(([, valor]) => valor !== undefined));
}

module.exports = { semIndefinidos };
