# Padrões de Projeto e Princípios SOLID

Este documento justifica cada padrão usado na API. Cada um segue o mesmo roteiro:
**problema → solução → onde está → trecho de código → o que aconteceria sem ele**.

| Padrão                                  | Categoria                       | Arquivo principal                                               |
| --------------------------------------- | ------------------------------- | --------------------------------------------------------------- |
| [Strategy](#1-strategy-gof)             | GoF comportamental              | `src/domain/strategies/`                                        |
| [Factory Method](#2-factory-method-gof) | GoF criacional                  | `src/domain/factories/EmprestimoFactory.js`                     |
| [Singleton](#3-singleton-gof)           | GoF criacional                  | `src/infrastructure/database/prismaClient.js`                   |
| [Repository](#4-repository-ddd)         | DDD / arquitetural              | `src/domain/repositories/` + `src/infrastructure/repositories/` |
| [GRASP](#5-grasp)                       | Atribuição de responsabilidades | controllers, entidades, factory, `container.js`                 |

Cada arquivo citado tem um comentário de cabeçalho `Padrão: ...` explicando o motivo no próprio código.

---

## 1. Strategy (GoF)

**Problema.** O prazo de devolução depende do tipo de usuário: aluno tem 7 dias, professor
tem 14. Escrever isso como `if (tipo === 'ALUNO') ... else ...` dentro do caso de uso faria a
condição crescer a cada novo tipo de usuário (servidor, visitante...). Seria preciso mexer em
código que já funciona.

**Solução.** Cada regra de prazo vira uma classe com a mesma interface (`dias` e
`calcularDataDevolucao()`). Quem usa a estratégia não sabe qual está usando.

**Onde está.**

- `src/domain/strategies/PrazoDevolucaoStrategy.js`: estratégia base (abstrata).
- `src/domain/strategies/PrazoAlunoStrategy.js`: 7 dias.
- `src/domain/strategies/PrazoProfessorStrategy.js`: 14 dias.

```js
class PrazoDevolucaoStrategy {
  get dias() {
    throw new Error('Subclasses de PrazoDevolucaoStrategy devem implementar "dias"');
  }

  calcularDataDevolucao(dataEmprestimo) {
    return adicionarDias(dataEmprestimo, this.dias);
  }
}

class PrazoProfessorStrategy extends PrazoDevolucaoStrategy {
  get dias() {
    return 14;
  }
}
```

**Sem ele.** O cálculo ficaria preso a um `if/else` no caso de uso. Cada novo tipo de usuário
exigiria alterar e testar de novo uma classe que já estava pronta, o que viola o
**Open/Closed Principle**. Com a Strategy, um novo tipo é só uma nova subclasse.

**Testes:** `tests/unit/domain/PrazoStrategies.test.js`.

---

## 2. Factory Method (GoF)

**Problema.** Para criar um empréstimo é preciso escolher a strategy certa pelo tipo do
usuário, calcular a data prevista e montar a entidade. Se cada caso de uso fizesse isso,
a lógica ficaria duplicada e cada um precisaria conhecer todas as strategies.

**Solução.** A `EmprestimoFactory` concentra a criação. O método `criar()` escolhe a strategy
e devolve um `Emprestimo` pronto. O mapa de strategies é recebido no construtor, então pode ser
trocado sem editar a fábrica.

**Onde está.** `src/domain/factories/EmprestimoFactory.js`, usada por `CriarEmprestimoUseCase`.

```js
class EmprestimoFactory {
  constructor(
    estrategias = {
      [TipoUsuario.ALUNO]: new PrazoAlunoStrategy(),
      [TipoUsuario.PROFESSOR]: new PrazoProfessorStrategy(),
    },
  ) {
    this.estrategias = estrategias;
  }

  /** Factory Method: cria um Emprestimo adequado ao tipo do usuário. */
  criar({ usuario, livro, dataEmprestimo = new Date() }) {
    const estrategia = this.obterEstrategia(usuario.tipo);
    return new Emprestimo({
      livroId: livro.id,
      usuarioId: usuario.id,
      dataEmprestimo,
      dataDevolucaoPrevista: estrategia.calcularDataDevolucao(dataEmprestimo),
    });
  }
}
```

**Sem ele.** O caso de uso faria `new PrazoAlunoStrategy()` e `new Emprestimo(...)` por conta
própria. Ficaria acoplado às classes concretas e acumularia uma responsabilidade que não é
dele (SRP). Um tipo de usuário sem regra de prazo também passaria sem erro; a fábrica lança
`ValidationError` nesse caso.

**Testes:** `tests/unit/domain/EmprestimoFactory.test.js`.

---

## 3. Singleton (GoF)

**Problema.** Cada `new PrismaClient()` abre seu próprio pool de conexões. Com três
repositórios, cada um criando o seu, a aplicação desperdiçaria conexões. No encerramento
(e nos testes) também seria preciso fechar todas.

**Solução.** A classe `Database` guarda uma única instância em um campo estático privado e
sempre a devolve em `getInstance()`. O construtor lança erro, então ninguém cria outra por engano.

**Onde está.** `src/infrastructure/database/prismaClient.js`, usado pelos repositórios Prisma,
pelo `container.js` e pelo `server.js` (no desligamento).

```js
class Database {
  static #instance = null;

  constructor() {
    throw new Error('Use Database.getInstance() em vez de new Database()');
  }

  static getInstance() {
    if (!Database.#instance) {
      Database.#instance = new PrismaClient();
    }
    return Database.#instance;
  }

  static async disconnect() {
    if (Database.#instance) {
      await Database.#instance.$disconnect();
      Database.#instance = null;
    }
  }
}
```

**Sem ele.** Haveria várias conexões abertas ao mesmo banco, e um `disconnect()` fecharia só
uma delas. Os testes de integração ficariam com conexões penduradas e o Jest não terminaria.

**Testes:** `tests/integration/repositories/PrismaRepositories.test.js` (verifica que
`getInstance()` sempre devolve o mesmo objeto e que `new Database()` é proibido).

---

## 4. Repository (DDD)

**Problema.** Os casos de uso precisam buscar e salvar livros, usuários e empréstimos. Se
chamassem o Prisma diretamente, a regra de negócio ficaria presa ao banco: trocar o ORM
exigiria reescrever os casos de uso, e testá-los exigiria um banco real.

**Solução.** O domínio define **contratos** (classes abstratas com os métodos necessários). A
infraestrutura entrega as **implementações** com Prisma, que convertem registros do banco em
entidades de domínio. O caso de uso só conhece o contrato.

**Onde está.**

- Contratos: `src/domain/repositories/{Livro,Usuario,Emprestimo}Repository.js`.
- Implementações: `src/infrastructure/repositories/Prisma{Livro,Usuario,Emprestimo}Repository.js`.

```js
// domínio: contrato
class LivroRepository {
  async findById(id) {
    throw new Error('Método não implementado');
  }
  // findAll, findByIsbn, create, update, delete...
}

// infraestrutura: implementação
class PrismaLivroRepository extends LivroRepository {
  constructor(prisma = Database.getInstance()) {
    super();
    this.prisma = prisma;
  }
  async findById(id) {
    return paraEntidade(await this.prisma.livro.findUnique({ where: { id } }));
  }
}

// teste unitário: mock no lugar do Prisma
const livroRepository = { findById: jest.fn().mockResolvedValue(livro) };
```

**Sem ele.** Os testes unitários dos casos de uso precisariam de banco de
dados, ficando lentos e frágeis. A troca de SQLite por PostgreSQL, ou de Prisma por outro ORM,
se espalharia por toda a aplicação. O `PrismaEmprestimoRepository` também encapsula a
**transação** que grava o empréstimo e atualiza o estoque do livro juntos.

**Testes:** `tests/integration/repositories/PrismaRepositories.test.js` (implementações) e
todos os testes em `tests/unit/application/` (contratos mockados).

---

## 5. GRASP

| Princípio GRASP                  | Onde                                                                            | Como se aplica                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Controller**                   | `src/interfaces/controllers/*Controller.js`                                     | Primeiro objeto depois da rota a receber a requisição. Só traduz HTTP → caso de uso → HTTP (status 200/201/204, cabeçalho `Location`). Não tem regra de negócio.   |
| **Creator**                      | `EmprestimoFactory`                                                             | Quem tem os dados para criar o `Emprestimo` (usuário, livro e prazo) é quem o cria.                                                                                |
| **Information Expert**           | `Livro.emprestar()`, `Emprestimo.statusEm()`, `Emprestimo.registrarDevolucao()` | A responsabilidade fica com quem tem a informação: o livro controla os próprios exemplares, e o empréstimo sabe se está atrasado comparando as próprias datas.     |
| **Pure Fabrication**             | `src/container.js`, repositórios                                                | Classes que não existem no domínio da biblioteca, criadas para manter coesão e baixo acoplamento. O container é o único lugar que faz `new` das classes concretas. |
| **Low Coupling / High Cohesion** | toda a estrutura                                                                | Cada caso de uso faz uma coisa só e recebe as dependências pelo construtor. As camadas só conhecem a camada de dentro.                                             |

```js
// Information Expert: o empréstimo calcula o próprio status
statusEm(hoje = new Date()) {
  if (this.foiDevolvido()) return StatusEmprestimo.DEVOLVIDO;
  return this.estaAtrasado(hoje) ? StatusEmprestimo.ATRASADO : StatusEmprestimo.ATIVO;
}

// Controller: só HTTP, sem regra de negócio
criar = async (req, res) => {
  const emprestimo = await this.criarEmprestimo.execute(req.validated.body);
  res.status(201).location(`/emprestimos/${emprestimo.id}`).json(emprestimo);
};
```

---

## 6. SOLID: onde cada princípio aparece

| Princípio                    | Evidência no código                                                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **S**: Single Responsibility | Um caso de uso por arquivo (`CriarLivroUseCase`, `DevolverEmprestimoUseCase`...). Validação de entrada no Zod (`validators/`), conversão de erro em HTTP no `errorHandler`, acesso a banco nos repositórios.                         |
| **O**: Open/Closed           | Novo tipo de usuário = nova `PrazoXStrategy` registrada na fábrica, sem editar os casos de uso. Um erro de domínio mais específico (ex: subclasse de `BusinessRuleError`) já é convertido pelo `errorHandler`, que usa `instanceof`. |
| **L**: Liskov Substitution   | `PrismaLivroRepository` pode substituir `LivroRepository` (e um mock também pode) sem que o caso de uso perceba. `PrazoAlunoStrategy` e `PrazoProfessorStrategy` são intercambiáveis.                                                |
| **I**: Interface Segregation | Cada caso de uso recebe só os repositórios que usa: `CriarLivroUseCase` recebe só `livroRepository`, e `RemoverLivroUseCase` recebe também `emprestimoRepository`. Os controllers recebem só os casos de uso do seu recurso.         |
| **D**: Dependency Inversion  | Os casos de uso dependem dos contratos de `domain/repositories`, não do Prisma. As implementações são injetadas pelo construtor a partir do `container.js`.                                                                          |

```js
// DIP + ISP: o caso de uso recebe apenas abstrações, por construtor
class CriarEmprestimoUseCase {
  constructor({ livroRepository, usuarioRepository, emprestimoRepository, emprestimoFactory }) {
    // ...
  }
}

// container.js: único lugar que conhece as classes concretas
const emprestimoRepository = new PrismaEmprestimoRepository(prisma);
new CriarEmprestimoUseCase({
  livroRepository,
  usuarioRepository,
  emprestimoRepository,
  emprestimoFactory,
});
```

Veja também o [diagrama de classes](diagrama-classes.md) e o
[diagrama de arquitetura](diagrama-arquitetura.md).
