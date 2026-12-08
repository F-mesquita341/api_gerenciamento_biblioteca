# Diagrama de Arquitetura (Pacotes e Camadas)

A API segue a **Clean Architecture** em camadas. As setas indicam "depende de".
A regra principal: **o domínio não depende de nenhuma outra camada** nem de bibliotecas
(Express, Prisma, Zod). Quem está de fora conhece quem está dentro, nunca o contrário.
Versões em imagem: [`img/diagrama-arquitetura.svg`](img/diagrama-arquitetura.svg) e
[`img/diagrama-sequencia.svg`](img/diagrama-sequencia.svg).

## Camadas e pacotes

```mermaid
flowchart TB
  cliente(["Cliente HTTP<br/>Postman · Swagger UI · Frontend"])

  subgraph interfaces["interfaces/ — Adaptadores HTTP (Express)"]
    direction LR
    routes["routes/<br/>livroRoutes · usuarioRoutes<br/>emprestimoRoutes"]
    middlewares["middlewares/<br/>validate · errorHandler · notFound"]
    validators["validators/<br/>schemas Zod"]
    controllers["controllers/<br/>LivroController · UsuarioController<br/>EmprestimoController"]
  end

  subgraph application["application/ — Casos de Uso"]
    direction LR
    ucLivro["useCases/livro/<br/>Criar · Listar · Buscar<br/>Atualizar · Remover"]
    ucUsuario["useCases/usuario/<br/>Criar · Listar · Buscar · Atualizar<br/>Remover · ListarEmprestimosDoUsuario"]
    ucEmprestimo["useCases/emprestimo/<br/>Criar · Listar · Buscar · Devolver"]
  end

  subgraph domain["domain/ — Regras de Negócio (JavaScript puro)"]
    direction LR
    entities["entities/<br/>Livro · Usuario · Emprestimo"]
    strategies["strategies/<br/>PrazoAluno · PrazoProfessor"]
    factories["factories/<br/>EmprestimoFactory"]
    contratos["repositories/<br/>contratos abstratos"]
    errors["errors/<br/>NotFound · Conflict<br/>BusinessRule · Validation"]
  end

  subgraph infrastructure["infrastructure/ — Banco de Dados"]
    direction LR
    prismaRepos["repositories/<br/>PrismaLivro · PrismaUsuario<br/>PrismaEmprestimo"]
    database["database/<br/>prismaClient (Singleton)"]
  end

  db[("SQLite<br/>prisma/dev.db")]
  container{{"container.js<br/>Composition Root<br/>(injeção de dependências)"}}

  cliente --> routes
  routes --> middlewares
  middlewares --> validators
  routes --> controllers
  controllers --> application
  application --> domain
  prismaRepos -. implementa .-> contratos
  prismaRepos --> entities
  prismaRepos --> database
  database --> db
  container -. monta .-> controllers
  container -. monta .-> application
  container -. monta .-> prismaRepos
```

| Camada         | Pasta                       | Responsabilidade                                                                                                                  | Depende de                  |
| -------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Interfaces     | `src/interfaces/`           | Receber HTTP, validar a entrada (Zod), chamar o caso de uso e devolver a resposta com o status correto. **Sem regra de negócio.** | application, domain (erros) |
| Aplicação      | `src/application/useCases/` | Orquestrar cada operação do sistema (um caso de uso por arquivo).                                                                 | domain                      |
| Domínio        | `src/domain/`               | Entidades, regras, padrões (Strategy, Factory) e contratos de repositório.                                                        | nada                        |
| Infraestrutura | `src/infrastructure/`       | Implementar os contratos de repositório com Prisma; conexão única (Singleton).                                                    | domain, Prisma              |
| Composição     | `src/container.js`          | Único lugar que instancia as classes concretas e injeta as dependências.                                                          | todas                       |

**Por que os casos de uso não dependem da infraestrutura?** Eles conhecem apenas os
_contratos_ (`domain/repositories`). O `container.js` entrega as implementações Prisma em
produção; nos testes unitários, entram mocks (`jest.fn()`). Isso é o **Dependency Inversion
Principle**.

## Fluxo de uma requisição: `POST /emprestimos`

```mermaid
sequenceDiagram
  autonumber
  actor C as Cliente
  participant R as emprestimoRoutes
  participant V as validate (Zod)
  participant Ctrl as EmprestimoController
  participant UC as CriarEmprestimoUseCase
  participant Repo as Repositórios (Prisma)
  participant L as Livro
  participant F as EmprestimoFactory
  participant S as PrazoStrategy
  participant DB as SQLite

  C->>R: POST /emprestimos { livroId, usuarioId }
  R->>V: valida o body
  alt dados inválidos
    V-->>C: 400 ValidationError
  end
  V->>Ctrl: req.validated.body
  Ctrl->>UC: execute({ livroId, usuarioId })
  UC->>Repo: findById(usuario) / findById(livro)
  Repo->>DB: SELECT
  alt usuário ou livro inexistente
    UC-->>C: 404 NotFoundError
  end
  UC->>Repo: existeAtrasadoPorUsuario / contarAtivosPorUsuario
  alt atraso ou 3 empréstimos ativos
    UC-->>C: 422 BusinessRuleError
  end
  UC->>L: emprestar()
  alt sem exemplares
    L-->>C: 422 BusinessRuleError
  end
  UC->>F: criar({ usuario, livro, hoje })
  F->>S: calcularDataDevolucao(hoje)
  S-->>F: hoje + 7 (aluno) ou + 14 (professor)
  F-->>UC: novo Emprestimo
  UC->>Repo: registrarEmprestimo(emprestimo, livro)
  Repo->>DB: INSERT empréstimo + UPDATE estoque (transação)
  Repo-->>UC: Emprestimo salvo
  UC-->>Ctrl: Emprestimo
  Ctrl-->>C: 201 Created + Location
```

Os erros lançados em qualquer ponto chegam ao middleware `errorHandler`, que os converte no
status HTTP adequado (400, 404, 409, 422 ou 500) no formato `{ erro: { tipo, mensagem } }`.
