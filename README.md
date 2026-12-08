# Biblioteca Escolar API

API RESTful para gerenciar o acervo, os usuários e os empréstimos de livros de uma biblioteca
escolar. Foi feita em **Node.js + Express** seguindo **Clean Architecture**, **SOLID**, padrões
**GoF/GRASP**, **DDD** e **TDD**, com documentação **Swagger**.

## Integrantes

| Nome                    | GitHub                                                             |
| ----------------------- | ------------------------------------------------------------------ |
| Felipe Mesquita Pinto   | [@F-mesquita341](https://github.com/F-mesquita341)                 |
| Wheverson de Abreu Lima | [@wheversonlima04-cloud](https://github.com/wheversonlima04-cloud) |

## Tema e regras de negócio

A biblioteca empresta livros para **alunos** e **professores**. São 3 entidades relacionadas:

- **Livro**: título, autor, ISBN (único), categoria e quantidade de exemplares disponíveis.
- **Usuário**: nome, matrícula (única), e-mail (único) e tipo (`ALUNO` ou `PROFESSOR`).
- **Empréstimo**: liga um usuário a um livro, com data do empréstimo, data prevista de
  devolução, data de devolução e status (`ATIVO`, `ATRASADO` ou `DEVOLVIDO`).

| #   | Regra                                                                                                                     | Resposta quando violada |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1   | Um usuário pode ter **no máximo 3 empréstimos ativos** ao mesmo tempo.                                                    | `422`                   |
| 2   | O prazo de devolução é de **7 dias para alunos** e **14 dias para professores**.                                          | —                       |
| 3   | Usuário com **devolução atrasada** não pode pegar livros novos.                                                           | `422`                   |
| 4   | Só é possível emprestar um livro com **exemplares disponíveis**.                                                          | `422`                   |
| 5   | A **devolução** devolve o exemplar ao estoque e marca o empréstimo como `DEVOLVIDO`. Devolver duas vezes não é permitido. | `422`                   |
| 6   | Livro ou usuário com **empréstimo em aberto ou histórico** não pode ser excluído. ISBN, matrícula e e-mail são únicos.    | `409`                   |

O status `ATRASADO` não é gravado no banco: é calculado a partir da data prevista de devolução,
então nunca fica desatualizado.

## Endpoints

Documentação interativa: **http://localhost:3000/api-docs** (JSON em `/api-docs.json`).

| Método | Rota                          | Descrição                                                  | Sucesso |
| ------ | ----------------------------- | ---------------------------------------------------------- | ------- |
| GET    | `/health`                     | Verifica se a API está no ar                               | 200     |
| GET    | `/livros`                     | Lista livros (filtros `?titulo=&autor=&categoria=`)        | 200     |
| POST   | `/livros`                     | Cadastra um livro                                          | 201     |
| GET    | `/livros/{id}`                | Busca um livro                                             | 200     |
| PUT    | `/livros/{id}`                | Atualiza um livro (parcial)                                | 200     |
| DELETE | `/livros/{id}`                | Remove um livro                                            | 204     |
| GET    | `/usuarios`                   | Lista usuários (filtros `?nome=&tipo=`)                    | 200     |
| POST   | `/usuarios`                   | Cadastra um usuário                                        | 201     |
| GET    | `/usuarios/{id}`              | Busca um usuário                                           | 200     |
| PUT    | `/usuarios/{id}`              | Atualiza um usuário (parcial)                              | 200     |
| DELETE | `/usuarios/{id}`              | Remove um usuário                                          | 204     |
| GET    | `/usuarios/{id}/emprestimos`  | Empréstimos de um usuário (filtro `?status=`)              | 200     |
| GET    | `/emprestimos`                | Lista empréstimos (filtros `?status=&usuarioId=&livroId=`) | 200     |
| POST   | `/emprestimos`                | Registra um empréstimo `{ livroId, usuarioId }`            | 201     |
| GET    | `/emprestimos/{id}`           | Busca um empréstimo                                        | 200     |
| PATCH  | `/emprestimos/{id}/devolucao` | Registra a devolução                                       | 200     |

Os erros seguem sempre o mesmo formato:

```json
{
  "erro": {
    "tipo": "ValidationError",
    "mensagem": "Dados de entrada inválidos",
    "detalhes": [{ "campo": "email", "mensagem": "E-mail inválido" }]
  }
}
```

| Status | Quando                                                                        |
| ------ | ----------------------------------------------------------------------------- |
| 400    | Dados inválidos (validação Zod), id não numérico ou JSON malformado           |
| 404    | Livro, usuário, empréstimo ou rota inexistente                                |
| 409    | ISBN/matrícula/e-mail duplicado, ou exclusão bloqueada por empréstimos        |
| 422    | Regra de negócio violada (limite, atraso, sem exemplares, devolução repetida) |
| 500    | Erro inesperado (mensagem genérica, sem expor detalhes internos)              |

### Exemplo

```bash
curl -X POST http://localhost:3000/emprestimos \
  -H "Content-Type: application/json" \
  -d '{ "livroId": 1, "usuarioId": 1 }'
```

```json
{
  "id": 4,
  "livroId": 1,
  "usuarioId": 1,
  "dataEmprestimo": "2026-12-07T12:00:00.000Z",
  "dataDevolucaoPrevista": "2026-12-14T12:00:00.000Z",
  "dataDevolucao": null,
  "status": "ATIVO"
}
```

## Padrões de projeto

A justificativa completa (problema, solução, onde está, trecho de código e o que aconteceria
sem o padrão) está em **[docs/padroes.md](docs/padroes.md)**.

| Padrão                                                        | Tipo  | Onde                                                            | Por quê                                                                                                                                         |
| ------------------------------------------------------------- | ----- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Strategy**                                                  | GoF   | `src/domain/strategies/`                                        | O prazo varia por tipo de usuário (7 ou 14 dias). Cada regra é uma classe, então um tipo novo não exige `if/else` no caso de uso (Open/Closed). |
| **Factory Method**                                            | GoF   | `src/domain/factories/EmprestimoFactory.js`                     | Centraliza a criação do empréstimo: escolhe a strategy pelo tipo do usuário e devolve a entidade com a data prevista já calculada.              |
| **Singleton**                                                 | GoF   | `src/infrastructure/database/prismaClient.js`                   | Garante um único `PrismaClient` (um único pool de conexões) compartilhado pelos repositórios.                                                   |
| **Repository**                                                | DDD   | `src/domain/repositories/` + `src/infrastructure/repositories/` | Os casos de uso dependem de contratos, não do Prisma. Nos testes unitários os contratos são substituídos por mocks.                             |
| **Controller, Creator, Information Expert, Pure Fabrication** | GRASP | controllers, factory, entidades, `container.js`                 | Distribuem as responsabilidades: o controller só traduz HTTP, a entidade decide sobre os próprios dados e o container monta as dependências.    |

## Arquitetura e SOLID

```
Cliente HTTP → interfaces (rotas, validação Zod, controllers)
             → application (casos de uso)
             → domain (entidades, regras, Strategy, Factory, contratos)
             ← infrastructure (repositórios Prisma, Singleton) implementa os contratos
```

O **domínio não depende de nenhuma outra camada** nem de bibliotecas externas. O
`src/container.js` é o único lugar que instancia as classes concretas e as injeta pelo
construtor.

| Princípio | Como foi aplicado                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------- |
| **S**RP   | Um caso de uso por arquivo; validação no Zod, tradução de erros no `errorHandler`, banco nos repositórios. |
| **O**CP   | Novo tipo de usuário = nova strategy de prazo, sem mexer nos casos de uso.                                 |
| **L**SP   | Implementação Prisma, mock de teste e contrato abstrato são intercambiáveis.                               |
| **I**SP   | Cada caso de uso recebe só os repositórios que usa.                                                        |
| **D**IP   | Casos de uso dependem de abstrações (`domain/repositories`) injetadas pelo `container.js`.                 |

Diagramas UML (renderizados pelo GitHub e também em SVG):

- [Diagrama de classes](docs/diagrama-classes.md) ([SVG](docs/img/diagrama-classes.svg))
- [Diagrama de arquitetura em camadas](docs/diagrama-arquitetura.md) ([SVG](docs/img/diagrama-arquitetura.svg))
- [Diagrama de sequência do `POST /emprestimos`](docs/diagrama-arquitetura.md#fluxo-de-uma-requisição-post-emprestimos) ([SVG](docs/img/diagrama-sequencia.svg))

## Como rodar

Pré-requisito: **Node.js 18 ou superior** (testado com o Node 24). Não é preciso instalar banco
de dados: o SQLite é um arquivo criado pelo próprio Prisma.

```bash
# 1. Instalar as dependências
npm install

# 2. Criar o arquivo de ambiente
cp .env.example .env          # Linux/macOS/Git Bash
copy .env.example .env        # Windows (cmd/PowerShell)

# 3. Gerar o Prisma Client, criar as tabelas e inserir os dados de exemplo
npm run setup

# 4. Subir a API em modo desenvolvimento (reinicia ao salvar)
npm run dev
```

A API sobe em **http://localhost:3000** e o Swagger em **http://localhost:3000/api-docs**.
Para produção use `npm start`.

Dados de exemplo inseridos pelo `npm run setup`:

| Usuário      | Tipo      | Situação                                                        |
| ------------ | --------- | --------------------------------------------------------------- |
| Ana Souza    | Aluno     | 1 empréstimo ativo; pode pegar mais livros                      |
| Bruno Lima   | Aluno     | Empréstimo **atrasado**; novos empréstimos são bloqueados (422) |
| Carla Mendes | Professor | Empréstimo devolvido; prazo de 14 dias                          |

Mais 5 livros (`Dom Casmurro`, `O Cortiço`, `Clean Code`, `Design Patterns`, `Vidas Secas`).

## Como testar

```bash
npm test                  # todos os testes
npm run test:coverage     # com relatório de cobertura (abre em coverage/lcov-report/index.html)
npm run test:unit         # só os unitários (sem banco)
npm run test:integration  # só os de integração (banco SQLite de teste)
```

Rode `npm run setup` uma vez antes dos testes (ele gera o Prisma Client).
Os testes de integração usam um banco separado (`prisma/test.db`), criado automaticamente.
O banco de desenvolvimento nunca é tocado.

| Tipo       | O que cobre                                                                                                                | Ferramentas      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Unitários  | Entidades, strategies, factory, casos de uso (repositórios mockados com `jest.fn()`), middlewares, coerência dos diagramas | Jest             |
| Integração | Repositórios Prisma com banco real; todas as rotas HTTP, status codes e o Swagger                                          | Jest + Supertest |

**Resultado atual: 325 testes passando (18 suítes)**. A cobertura mínima exigida é 40% e
está configurada como limite no `jest.config.js`.

| Statements | Branches | Functions | Lines  |
| ---------- | -------- | --------- | ------ |
| 95,6%      | 89,95%   | 85,33%    | 95,32% |

### TDD

O caso de uso **`CriarEmprestimoUseCase`** (a funcionalidade com mais regras de negócio) foi
feito com TDD: os 9 testes foram escritos antes do código. O ciclo ficou registrado no Git em
commits separados:

| Fase                   | Commit                                                                |
| ---------------------- | --------------------------------------------------------------------- |
| Vermelho               | `test(red): especifica CriarEmprestimoUseCase antes da implementacao` |
| Verde                  | `feat(green): implementa CriarEmprestimoUseCase`                      |
| Refatoração e registro | `docs: registra o ciclo TDD do CriarEmprestimoUseCase`                |

Passo a passo, saídas do Jest e o que mudou na refatoração: **[docs/TDD.md](docs/TDD.md)**.

## Checklist de requisitos

Cada critério da avaliação, com a evidência correspondente e o resultado da verificação final
em um clone limpo: **[docs/CHECKLIST.md](docs/CHECKLIST.md)**.

## Documentação Swagger

- Interface: **http://localhost:3000/api-docs**
- Documento OpenAPI 3: **http://localhost:3000/api-docs.json**

Todos os 16 endpoints têm descrição, parâmetros, corpo de exemplo e as respostas possíveis
(sucesso, 400, 404, 409, 422 e 500). A especificação é gerada a partir de comentários
`#swagger` nas rotas:

```bash
npm run swagger   # regenera o swagger.json
```

## Estrutura de pastas

```
src/
├── domain/                 # Regras de negócio. JavaScript puro, sem dependências externas
│   ├── entities/           #   Livro, Usuario, Emprestimo
│   ├── errors/             #   ValidationError, NotFoundError, ConflictError, BusinessRuleError
│   ├── strategies/         #   Strategy: prazo de devolução por tipo de usuário
│   ├── factories/          #   Factory Method: criação de empréstimos
│   └── repositories/       #   Contratos (abstrações) dos repositórios
├── application/
│   └── useCases/           # Um caso de uso por arquivo (livro/, usuario/, emprestimo/)
├── infrastructure/
│   ├── database/           # Singleton do PrismaClient
│   └── repositories/       # Implementações dos contratos com Prisma
├── interfaces/             # Camada HTTP (Express)
│   ├── routes/             #   Rotas + comentários do Swagger
│   ├── controllers/        #   Traduzem HTTP ↔ casos de uso
│   ├── validators/         #   Schemas Zod
│   └── middlewares/        #   validate, errorHandler, notFound
├── utils/                  # Funções auxiliares (datas, objetos)
├── container.js            # Composition Root: injeção de dependências
├── app.js                  # Configura o Express (usado também pelos testes)
└── server.js               # Sobe o servidor e encerra a conexão com o banco
prisma/                     # schema.prisma, migrations e seed
tests/
├── unit/                   # Domínio, casos de uso, middlewares e diagramas
├── integration/            # Repositórios e rotas (Supertest)
├── helpers/                # Fábricas de dados para os testes
└── setup/                  # Banco de teste, limpeza entre testes
docs/                       # Padrões, TDD, checklist e diagramas UML
swagger.js / swagger.json   # Geração e especificação OpenAPI
```

## Tecnologias

| Tecnologia                           | Uso                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| Node.js 18+ / Express 5              | Servidor HTTP (o Express 5 encaminha erros de funções `async` ao middleware) |
| Prisma 6 + SQLite                    | ORM, migrations e banco em arquivo                                           |
| Zod 3                                | Validação das entradas, com mensagens em português                           |
| Jest 30 + Supertest                  | Testes unitários, de integração e cobertura                                  |
| swagger-autogen + swagger-ui-express | Geração e exibição da documentação OpenAPI 3                                 |
| ESLint 9 + Prettier                  | Padronização do código                                                       |
| dotenv / nodemon                     | Variáveis de ambiente / recarga automática em desenvolvimento                |

| Script                                   | O que faz                                                               |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| `npm run dev`                            | Sobe a API com recarga automática                                       |
| `npm start`                              | Sobe a API                                                              |
| `npm run setup`                          | Gera o Prisma Client, aplica as migrations e insere os dados de exemplo |
| `npm run db:migrate`                     | Cria uma nova migration (desenvolvimento)                               |
| `npm run db:deploy`                      | Aplica as migrations existentes                                         |
| `npm run db:seed`                        | Reinsere os dados de exemplo                                            |
| `npm test`                               | Roda todos os testes                                                    |
| `npm run test:coverage`                  | Testes com cobertura                                                    |
| `npm run test:unit` / `test:integration` | Testes por tipo                                                         |
| `npm run lint`                           | ESLint                                                                  |
| `npm run format`                         | Prettier                                                                |
| `npm run swagger`                        | Regenera o `swagger.json`                                               |

> O ESLint 9 usa o formato _flat config_, por isso a configuração está em
> `eslint.config.js` (e não no antigo `.eslintrc.json`).

## Organização no Git

- Cada etapa foi desenvolvida em uma branch `feature/*` e integrada na `main` com merge
  (`--no-ff`), mantendo o histórico de cada funcionalidade.
- As mensagens seguem o padrão _Conventional Commits_ (`feat`, `test`, `docs`, `chore`...).
- As etapas 9 e 10 foram integradas por Pull Request no GitHub
  ([#1](https://github.com/F-mesquita341/api_gerenciamento_biblioteca/pull/1) e
  [#2](https://github.com/F-mesquita341/api_gerenciamento_biblioteca/pull/2)).
- Os commits estão divididos entre os dois integrantes.
- O `.gitattributes` mantém as quebras de linha em LF em qualquer sistema operacional.

| Branch                         | Conteúdo                                                   |
| ------------------------------ | ---------------------------------------------------------- |
| `feature/setup-projeto`        | Configuração do projeto, ESLint, Prettier e Jest           |
| `feature/dominio`              | Entidades, Strategy, Factory e contratos de repositório    |
| `feature/tdd-criar-emprestimo` | Caso de uso de empréstimo feito com TDD                    |
| `feature/banco-prisma`         | Schema, migration, seed, Singleton e repositórios Prisma   |
| `feature/casos-de-uso`         | Casos de uso de livros, usuários e empréstimos             |
| `feature/camada-http`          | Validação Zod, middlewares, controllers, rotas e container |
| `feature/testes-integracao`    | Testes de integração das rotas com Supertest               |
| `feature/swagger`              | Documentação OpenAPI em `/api-docs`                        |
| `feature/documentacao`         | Diagramas UML, padrões e README                            |
| `feature/checklist-final`      | Verificação final e checklist de requisitos                |
