/**
 * Gera o swagger.json (OpenAPI 3) a partir dos comentários #swagger das rotas.
 * Uso: npm run swagger
 *
 * As rotas são criadas por funções (para receber os controllers por injeção de
 * dependência), por isso cada rota informa seu caminho completo com `#swagger.path`.
 */
const swaggerAutogen = require('swagger-autogen')({
  openapi: '3.0.0',
  language: 'pt-BR',
  autoHeaders: false,
  autoQuery: false,
  autoBody: false,
});

const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (nome) => ({ $ref: `#/components/schemas/${nome}` });

const doc = {
  info: {
    title: 'Biblioteca Escolar API',
    version: '1.0.0',
    description: [
      'API RESTful para gerenciar o empréstimo de livros de uma biblioteca escolar.',
      '',
      '**Regras de negócio**',
      '- Um usuário pode ter no máximo **3 empréstimos** em aberto ao mesmo tempo.',
      '- Prazo de devolução: **7 dias** para alunos e **14 dias** para professores.',
      '- Usuário com devolução **atrasada** não pode fazer novos empréstimos.',
      '- Só é possível emprestar livros com exemplares disponíveis; a devolução repõe o estoque.',
      '- Livros e usuários com empréstimos (em aberto ou no histórico) não podem ser removidos.',
      '',
      'Todos os erros seguem o formato `{ "erro": { "tipo", "mensagem", "detalhes?" } }`.',
    ].join('\n'),
  },
  servers: [{ url: 'http://localhost:3000', description: 'Ambiente local' }],
  tags: [
    { name: 'Livros', description: 'Cadastro e consulta do acervo' },
    { name: 'Usuários', description: 'Alunos e professores' },
    { name: 'Empréstimos', description: 'Empréstimo e devolução de livros' },
    { name: 'Sistema', description: 'Verificação de funcionamento' },
  ],
  components: {
    '@schemas': {
      Livro: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          titulo: { type: 'string', example: 'Dom Casmurro' },
          autor: { type: 'string', example: 'Machado de Assis' },
          isbn: { type: 'string', example: '9788535910663' },
          categoria: { type: 'string', nullable: true, example: 'Romance' },
          quantidadeDisponivel: { type: 'integer', example: 3 },
        },
      },
      NovoLivro: {
        type: 'object',
        required: ['titulo', 'autor', 'isbn'],
        properties: {
          titulo: { type: 'string', example: 'Dom Casmurro' },
          autor: { type: 'string', example: 'Machado de Assis' },
          isbn: { type: 'string', example: '9788535910663', description: 'Único no acervo' },
          categoria: { type: 'string', nullable: true, example: 'Romance' },
          quantidadeDisponivel: {
            type: 'integer',
            minimum: 0,
            default: 0,
            example: 3,
          },
        },
      },
      AtualizarLivro: {
        type: 'object',
        description: 'Informe apenas os campos que deseja alterar (ao menos um).',
        properties: {
          titulo: { type: 'string', example: 'Dom Casmurro (edição comentada)' },
          autor: { type: 'string' },
          isbn: { type: 'string' },
          categoria: { type: 'string', nullable: true },
          quantidadeDisponivel: { type: 'integer', minimum: 0, example: 5 },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', example: 'Ana Souza' },
          matricula: { type: 'string', example: '2024001' },
          email: { type: 'string', format: 'email', example: 'ana@escola.com' },
          tipo: { type: 'string', enum: ['ALUNO', 'PROFESSOR'], example: 'ALUNO' },
        },
      },
      NovoUsuario: {
        type: 'object',
        required: ['nome', 'matricula', 'email', 'tipo'],
        properties: {
          nome: { type: 'string', example: 'Ana Souza' },
          matricula: { type: 'string', example: '2024001', description: 'Única' },
          email: {
            type: 'string',
            format: 'email',
            example: 'ana@escola.com',
            description: 'Único',
          },
          tipo: { type: 'string', enum: ['ALUNO', 'PROFESSOR'], example: 'ALUNO' },
        },
      },
      AtualizarUsuario: {
        type: 'object',
        description: 'Informe apenas os campos que deseja alterar (ao menos um).',
        properties: {
          nome: { type: 'string', example: 'Ana Souza Lima' },
          matricula: { type: 'string' },
          email: { type: 'string', format: 'email' },
          tipo: { type: 'string', enum: ['ALUNO', 'PROFESSOR'], example: 'PROFESSOR' },
        },
      },
      Emprestimo: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          livroId: { type: 'integer', example: 1 },
          usuarioId: { type: 'integer', example: 1 },
          dataEmprestimo: {
            type: 'string',
            format: 'date-time',
            example: '2026-12-07T10:00:00.000Z',
          },
          dataDevolucaoPrevista: {
            type: 'string',
            format: 'date-time',
            example: '2026-12-14T10:00:00.000Z',
          },
          dataDevolucao: { type: 'string', format: 'date-time', nullable: true, example: null },
          status: {
            type: 'string',
            enum: ['ATIVO', 'ATRASADO', 'DEVOLVIDO'],
            example: 'ATIVO',
            description: 'ATRASADO é calculado: não devolvido e com a data prevista vencida.',
          },
        },
      },
      NovoEmprestimo: {
        type: 'object',
        required: ['livroId', 'usuarioId'],
        properties: {
          livroId: { type: 'integer', example: 1 },
          usuarioId: { type: 'integer', example: 1 },
        },
      },
      Erro: {
        type: 'object',
        properties: {
          erro: {
            type: 'object',
            properties: {
              tipo: { type: 'string', example: 'NotFoundError' },
              mensagem: { type: 'string', example: 'Livro 99 não encontrado' },
            },
          },
        },
      },
      ErroValidacao: {
        type: 'object',
        properties: {
          erro: {
            type: 'object',
            properties: {
              tipo: { type: 'string', example: 'ValidationError' },
              mensagem: { type: 'string', example: 'Dados de entrada inválidos' },
              detalhes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    campo: { type: 'string', example: 'body.titulo' },
                    mensagem: { type: 'string', example: 'Campo obrigatório' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// Respostas de erro reutilizadas nos comentários das rotas.
doc.components.responses = {
  ErroValidacao: { description: 'Dados de entrada inválidos', ...json(ref('ErroValidacao')) },
  NaoEncontrado: { description: 'Recurso não encontrado', ...json(ref('Erro')) },
  Conflito: {
    description: 'Conflito com dados existentes',
    content: {
      'application/json': {
        schema: ref('Erro'),
        example: { erro: { tipo: 'ConflictError', mensagem: 'Já existe um livro com o ISBN 123' } },
      },
    },
  },
  RegraDeNegocio: {
    description: 'Regra de negócio violada',
    content: {
      'application/json': {
        schema: ref('Erro'),
        example: {
          erro: {
            tipo: 'BusinessRuleError',
            mensagem: 'Usuário já possui 3 empréstimos ativos (limite atingido)',
          },
        },
      },
    },
  },
  ErroInterno: {
    description: 'Erro interno do servidor',
    content: {
      'application/json': {
        schema: ref('Erro'),
        example: {
          erro: {
            tipo: 'InternalServerError',
            mensagem: 'Erro interno do servidor. Tente novamente mais tarde.',
          },
        },
      },
    },
  },
};

const arquivoSaida = './swagger.json';
const arquivosDeRotas = [
  './src/app.js',
  './src/interfaces/routes/livroRoutes.js',
  './src/interfaces/routes/usuarioRoutes.js',
  './src/interfaces/routes/emprestimoRoutes.js',
];

swaggerAutogen(arquivoSaida, arquivosDeRotas, doc);
