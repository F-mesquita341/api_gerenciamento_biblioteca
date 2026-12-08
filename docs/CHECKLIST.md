# Checklist de Requisitos

Cada critério da avaliação ligado ao que foi entregue e onde conferir.
Verificação final feita em um clone limpo do GitHub, seguindo apenas o README.

## Critérios de avaliação

| Critério           | Pts | O que foi pedido                                                     | Evidência                                                                                                                                                                                                                                            |
| ------------------ | --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Funcionalidade     | 20  | CRUD, regras de negócio, status HTTP corretos                        | CRUD de livros e usuários, empréstimo e devolução ([endpoints](../README.md#endpoints)); 6 regras de negócio; respostas 200/201/204/400/404/409/422/500 testadas em `tests/integration/api/`                                                         |
| Arquitetura        | 20  | Clean Architecture em camadas, injeção de dependências               | `src/domain`, `src/application`, `src/infrastructure`, `src/interfaces`; composição em `src/container.js`; [diagrama de arquitetura](diagrama-arquitetura.md)                                                                                        |
| Padrões de projeto | 15  | Pelo menos 2 padrões GoF justificados                                | Strategy, Factory Method e Singleton (GoF), Repository (DDD) e GRASP; justificativa em [padroes.md](padroes.md) e no cabeçalho de cada arquivo                                                                                                       |
| SOLID              | 10  | Aplicação dos princípios                                             | Tabela de evidências em [padroes.md](padroes.md#6-solid-onde-cada-princípio-aparece)                                                                                                                                                                 |
| Testes e TDD       | 15  | Jest com mocks, 1 funcionalidade em TDD, cobertura de pelo menos 40% | 325 testes; mocks com `jest.fn()` nos casos de uso; TDD do `CriarEmprestimoUseCase` em [TDD.md](TDD.md) com commits `test(red)` e `feat(green)`; cobertura de 95,6% (limite de 40% no `jest.config.js`)                                              |
| Documentação       | 10  | Swagger em `/api-docs` e README completo                             | 16 endpoints documentados (verificado por `tests/integration/api/swagger.test.js`); [README](../README.md) com todas as seções                                                                                                                       |
| Organização        | 5   | Branches, Pull Requests e commits dos dois integrantes               | Uma branch `feature/*` por etapa (10 branches); Pull Requests [#1](https://github.com/F-mesquita341/api_gerenciamento_biblioteca/pull/1) e [#2](https://github.com/F-mesquita341/api_gerenciamento_biblioteca/pull/2); commits de Felipe e Wheverson |
| Diagramas          | 5   | Diagrama de classes e de arquitetura                                 | [Classes](diagrama-classes.md), [arquitetura e sequência](diagrama-arquitetura.md), também em SVG; `tests/unit/docs/diagramas.test.js` confere se batem com o código                                                                                 |

## Requisitos técnicos

| Requisito                           | Situação | Onde                                                        |
| ----------------------------------- | -------- | ----------------------------------------------------------- |
| Node.js + Express                   | ✅       | `src/app.js`, `src/server.js`                               |
| Pelo menos 2 entidades relacionadas | ✅ (3)   | `Livro`, `Usuario`, `Emprestimo` em `src/domain/entities/`  |
| Banco de dados                      | ✅       | Prisma + SQLite (`prisma/schema.prisma`, migrations, seed)  |
| Validação com Zod                   | ✅       | `src/interfaces/validators/` + middleware `validate`        |
| Middleware de erros                 | ✅       | `src/interfaces/middlewares/errorHandler.js`                |
| Testes unitários com mocks          | ✅       | `tests/unit/application/`                                   |
| Testes de integração                | ✅       | `tests/integration/` (Supertest + banco de teste separado)  |
| Swagger em `/api-docs`              | ✅       | `swagger.js`, `swagger.json`, `src/app.js`                  |
| ESLint e Prettier                   | ✅       | `eslint.config.js` (ESLint 9, _flat config_), `.prettierrc` |
| `.env.example`                      | ✅       | raiz do projeto                                             |
| README com as seções pedidas        | ✅       | [README.md](../README.md)                                   |

## Verificação final

Executada a partir de um `git clone` do repositório público:

| Passo                    | Resultado                                                  |
| ------------------------ | ---------------------------------------------------------- |
| `npm install`            | ✅                                                         |
| `copy .env.example .env` | ✅                                                         |
| `npm run setup`          | ✅ Prisma Client gerado, migration aplicada, seed inserido |
| `npm run dev`            | ✅ API em `http://localhost:3000`                          |
| `npm test`               | ✅ 325 testes, 18 suítes                                   |
| `npm run test:coverage`  | ✅ 95,6% de statements (mínimo 40%)                        |
| `npm run lint`           | ✅ sem erros                                               |
| `npx prettier --check .` | ✅                                                         |
| `npm run swagger`        | ✅ gera o mesmo `swagger.json` versionado                  |

**Problema encontrado e corrigido na verificação.** No primeiro clone limpo, o Git para Windows
(`core.autocrlf=true`, o padrão) baixou os arquivos com quebras de linha CRLF. Com isso, o teste
dos diagramas falhou, o Prettier acusou 82 arquivos e o `swagger.json` gerado ficou diferente.
Correções: o `.gitattributes` força LF em qualquer sistema, e o teste dos diagramas passou a aceitar
CRLF. O clone foi refeito e todos os passos acima passaram.

Roteiro manual das regras de negócio, com a API rodando:

| Cenário                                   | Esperado                     | Resultado |
| ----------------------------------------- | ---------------------------- | --------- |
| Aluno faz 3 empréstimos                   | 201                          | ✅        |
| Prazo do aluno                            | 7 dias                       | ✅        |
| 4º empréstimo do aluno                    | 422                          | ✅        |
| Prazo do professor                        | 14 dias                      | ✅        |
| Usuário com devolução atrasada pede livro | 422                          | ✅        |
| Devolução                                 | 200, `DEVOLVIDO`, estoque +1 | ✅        |
| Devolver duas vezes                       | 422                          | ✅        |
| Excluir livro com empréstimo              | 409                          | ✅        |
| Corpo inválido                            | 400 com detalhes do Zod      | ✅        |
| Id inexistente / não numérico             | 404 / 400                    | ✅        |
| Rota inexistente                          | 404                          | ✅        |
| Matrícula duplicada                       | 409                          | ✅        |
| Filtro `?status=ATRASADO`                 | lista só os atrasados        | ✅        |
| `GET /api-docs`                           | 200                          | ✅        |
