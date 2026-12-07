const { ValidationError } = require('../../domain/errors');

const PARTES = ['params', 'query', 'body'];

/**
 * Middleware de validação com Zod.
 *
 * Uso: router.post('/', validate({ body: criarLivroSchema }), controller.criar)
 *
 * Valida cada parte informada da requisição. Se tudo estiver certo, os dados já
 * convertidos (ex: id "3" → 3) ficam em `req.validated`. Caso contrário, encaminha um
 * ValidationError com a lista de campos inválidos (o errorHandler responde 400).
 * Obs: no Express 5 `req.query` é somente leitura, por isso usamos `req.validated`.
 */
function validate(schemas) {
  return (req, _res, next) => {
    const detalhes = [];
    const validated = {};

    for (const parte of PARTES) {
      const schema = schemas[parte];
      if (!schema) continue;

      const resultado = schema.safeParse(req[parte] ?? {});
      if (resultado.success) {
        validated[parte] = resultado.data;
      } else {
        for (const issue of resultado.error.issues) {
          detalhes.push({ campo: [parte, ...issue.path].join('.'), mensagem: issue.message });
        }
      }
    }

    if (detalhes.length > 0) {
      return next(new ValidationError('Dados de entrada inválidos', detalhes));
    }

    req.validated = validated;
    return next();
  };
}

module.exports = validate;
