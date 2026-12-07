const { z } = require('zod');

/**
 * Mensagens de validação do Zod em português, aplicadas a todos os schemas.
 */
function mensagensEmPortugues(issue, ctx) {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined') return { message: 'Campo obrigatório' };
      return { message: `Tipo inválido: esperado ${issue.expected}, recebido ${issue.received}` };
    case z.ZodIssueCode.too_small:
      if (issue.type === 'string') return { message: 'Não pode ser vazio' };
      if (issue.type === 'number') {
        return {
          message: issue.inclusive
            ? `Deve ser maior ou igual a ${issue.minimum}`
            : `Deve ser maior que ${issue.minimum}`,
        };
      }
      break;
    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'email') return { message: 'E-mail inválido' };
      break;
    case z.ZodIssueCode.invalid_enum_value:
      return { message: `Valor inválido. Use: ${issue.options.join(', ')}` };
    default:
      break;
  }
  return { message: ctx.defaultError };
}

z.setErrorMap(mensagensEmPortugues);

/** `:id` da rota: converte a string da URL em inteiro positivo. */
const idParam = z.object({
  id: z.coerce.number({ invalid_type_error: 'O id deve ser um número' }).int().positive(),
});

/** Texto opcional de filtro na query string. */
const textoOpcional = z.string().trim().min(1).optional();

/** Id opcional na query string (ex: ?usuarioId=3). */
const idOpcional = z.coerce.number().int().positive().optional();

/** Exige que o body tenha ao menos um campo (usado nas atualizações). */
const naoVazio = (schema) =>
  schema.refine((dados) => Object.keys(dados).length > 0, {
    message: 'Informe ao menos um campo para atualizar',
  });

module.exports = { z, idParam, textoOpcional, idOpcional, naoVazio };
