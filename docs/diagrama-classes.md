# Diagrama de Classes (UML)

Entidades do domínio, seus relacionamentos e as classes dos padrões de projeto.
O diagrama é escrito em [Mermaid](https://mermaid.js.org/) e o GitHub o exibe como imagem.
Versão em imagem: [`img/diagrama-classes.svg`](img/diagrama-classes.svg).

> Este diagrama é verificado automaticamente: o teste `tests/unit/docs/diagramas.test.js`
> confere se cada classe e método aqui descritos existem no código.

```mermaid
classDiagram
  direction TB

  class Livro {
    +int id
    +string titulo
    +string autor
    +string isbn
    +string categoria
    +int quantidadeDisponivel
    +temExemplarDisponivel() bool
    +emprestar() void
    +devolver() void
  }

  class Usuario {
    +int id
    +string nome
    +string matricula
    +string email
    +TipoUsuario tipo
    +isProfessor() bool
  }

  class Emprestimo {
    +int id
    +int livroId
    +int usuarioId
    +Date dataEmprestimo
    +Date dataDevolucaoPrevista
    +Date dataDevolucao
    +StatusEmprestimo status
    +foiDevolvido() bool
    +estaAtrasado(hoje) bool
    +statusEm(hoje) StatusEmprestimo
    +registrarDevolucao(hoje) void
    +toJSON() object
  }

  class TipoUsuario {
    <<enumeration>>
    ALUNO
    PROFESSOR
  }

  class StatusEmprestimo {
    <<enumeration>>
    ATIVO
    ATRASADO
    DEVOLVIDO
  }

  Usuario "1" --> "0..*" Emprestimo : realiza
  Livro "1" --> "0..*" Emprestimo : é emprestado em
  Usuario ..> TipoUsuario
  Emprestimo ..> StatusEmprestimo

  %% ---------- Strategy (GoF) ----------
  class PrazoDevolucaoStrategy {
    <<abstract>>
    +int dias
    +calcularDataDevolucao(dataEmprestimo) Date
  }
  class PrazoAlunoStrategy {
    +int dias = 7
  }
  class PrazoProfessorStrategy {
    +int dias = 14
  }
  PrazoDevolucaoStrategy <|-- PrazoAlunoStrategy
  PrazoDevolucaoStrategy <|-- PrazoProfessorStrategy

  %% ---------- Factory Method (GoF) + Creator (GRASP) ----------
  class EmprestimoFactory {
    -Map~TipoUsuario, PrazoDevolucaoStrategy~ estrategias
    +obterEstrategia(tipoUsuario) PrazoDevolucaoStrategy
    +criar(usuario, livro, dataEmprestimo) Emprestimo
  }
  EmprestimoFactory o-- PrazoDevolucaoStrategy : usa
  EmprestimoFactory ..> Emprestimo : cria

  %% ---------- Repository (contratos do domínio) ----------
  class LivroRepository {
    <<abstract>>
    +findAll(filtros) Livro[]
    +findById(id) Livro
    +findByIsbn(isbn) Livro
    +create(livro) Livro
    +update(livro) Livro
    +delete(id) void
  }
  class UsuarioRepository {
    <<abstract>>
    +findAll(filtros) Usuario[]
    +findById(id) Usuario
    +findByMatricula(matricula) Usuario
    +findByEmail(email) Usuario
    +create(usuario) Usuario
    +update(usuario) Usuario
    +delete(id) void
  }
  class EmprestimoRepository {
    <<abstract>>
    +findAll(filtros) Emprestimo[]
    +findById(id) Emprestimo
    +contarAtivosPorUsuario(usuarioId) int
    +existeAtrasadoPorUsuario(usuarioId, hoje) bool
    +existeAtivoPorLivro(livroId) bool
    +existePorLivro(livroId) bool
    +existePorUsuario(usuarioId) bool
    +registrarEmprestimo(emprestimo, livro) Emprestimo
    +registrarDevolucao(emprestimo, livro) Emprestimo
  }

  %% ---------- Implementações (infraestrutura) ----------
  class PrismaLivroRepository
  class PrismaUsuarioRepository
  class PrismaEmprestimoRepository
  LivroRepository <|-- PrismaLivroRepository
  UsuarioRepository <|-- PrismaUsuarioRepository
  EmprestimoRepository <|-- PrismaEmprestimoRepository

  %% ---------- Singleton (GoF) ----------
  class Database {
    <<singleton>>
    -PrismaClient instance$
    +getInstance()$ PrismaClient
    +disconnect()$ void
  }
  PrismaLivroRepository ..> Database
  PrismaUsuarioRepository ..> Database
  PrismaEmprestimoRepository ..> Database

  %% ---------- Caso de uso principal (desenvolvido com TDD) ----------
  class CriarEmprestimoUseCase {
    +execute(livroId, usuarioId) Emprestimo
    -buscarUsuario(id) Usuario
    -buscarLivro(id) Livro
    -validarElegibilidade(usuario, hoje) void
  }
  CriarEmprestimoUseCase --> LivroRepository
  CriarEmprestimoUseCase --> UsuarioRepository
  CriarEmprestimoUseCase --> EmprestimoRepository
  CriarEmprestimoUseCase --> EmprestimoFactory
```

## Leitura do diagrama

| Elemento                      | Explicação                                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `Usuario 1 → 0..* Emprestimo` | Um usuário pode ter vários empréstimos (no máximo 3 em aberto).                                                  |
| `Livro 1 → 0..* Emprestimo`   | Um livro pode ser emprestado várias vezes; cada empréstimo usa um exemplar.                                      |
| `StatusEmprestimo`            | No banco ficam só `ATIVO` e `DEVOLVIDO`; `ATRASADO` é calculado por `statusEm(hoje)`.                            |
| Strategy                      | `PrazoAlunoStrategy` (7 dias) e `PrazoProfessorStrategy` (14 dias) herdam o cálculo de `PrazoDevolucaoStrategy`. |
| Factory Method                | `EmprestimoFactory.criar()` escolhe a strategy pelo tipo do usuário e devolve o `Emprestimo` pronto.             |
| Repository                    | Contratos abstratos no domínio; implementações Prisma na infraestrutura (Dependency Inversion).                  |
| Singleton                     | `Database.getInstance()` garante um único `PrismaClient` compartilhado pelos repositórios.                       |

Os demais casos de uso (CRUD de livros/usuários, listar, buscar e devolver empréstimos) seguem
o mesmo formato do `CriarEmprestimoUseCase`: recebem os repositórios no construtor e expõem
um único método `execute()`. Eles aparecem no [diagrama de arquitetura](diagrama-arquitetura.md).
