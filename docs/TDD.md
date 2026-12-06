# Evidência de TDD — `CriarEmprestimoUseCase`

A funcionalidade **criar empréstimo** foi desenvolvida seguindo o ciclo
**Vermelho → Verde → Refatoração**. Ela concentra as principais regras de negócio da API.

- Teste: [`tests/unit/application/emprestimo/CriarEmprestimoUseCase.test.js`](../tests/unit/application/emprestimo/CriarEmprestimoUseCase.test.js)
- Código: [`src/application/useCases/emprestimo/CriarEmprestimoUseCase.js`](../src/application/useCases/emprestimo/CriarEmprestimoUseCase.js)

## Comportamentos especificados pelos testes

| #   | Comportamento esperado                                             | Resultado                    |
| --- | ------------------------------------------------------------------ | ---------------------------- |
| 1   | Aluno recebe prazo de 7 dias                                       | empréstimo criado            |
| 2   | Professor recebe prazo de 14 dias                                  | empréstimo criado            |
| 3   | Livro perde 1 exemplar disponível e é salvo junto com o empréstimo | `quantidadeDisponivel` 2 → 1 |
| 4   | Usuário inexistente                                                | `NotFoundError` (404)        |
| 5   | Livro inexistente                                                  | `NotFoundError` (404)        |
| 6   | Usuário com 3 empréstimos ativos                                   | `BusinessRuleError` (422)    |
| 7   | Usuário com 2 empréstimos ativos ainda pode emprestar              | empréstimo criado            |
| 8   | Usuário com devolução atrasada                                     | `BusinessRuleError` (422)    |
| 9   | Livro sem exemplares disponíveis                                   | `BusinessRuleError` (422)    |

Todas as dependências (repositórios) são **mocks** (`jest.fn()`), e a data atual é injetada
(`obterDataAtual`) para que os testes sejam determinísticos.

## 1. Vermelho

Os 9 testes foram escritos **antes** do caso de uso existir.

Primeira execução: a suíte nem roda, porque o módulo não existe:

```
FAIL tests/unit/application/emprestimo/CriarEmprestimoUseCase.test.js
  ● Test suite failed to run
    Cannot find module '../../../../src/application/useCases/emprestimo/CriarEmprestimoUseCase'
```

Em seguida foi criada uma classe vazia (`execute()` lança "Não implementado") para confirmar
que os testes falham pelo **comportamento**, e não só pela ausência do arquivo:

```
Tests:       9 failed, 9 total
```

## 2. Verde

Implementação mínima, com toda a lógica direto no método `execute()` e o limite `3` escrito
no próprio `if`:

```
Tests:       9 passed, 9 total
```

## 3. Refatoração

Com os testes verdes, o código foi melhorado sem alterar o comportamento:

- Número mágico `3` → constante `LIMITE_EMPRESTIMOS_SIMULTANEOS`.
- `execute()` dividido em `buscarUsuario()`, `buscarLivro()` e `validarElegibilidade()`,
  ficando legível como uma lista de passos.
- `obterDataAtual` ganhou valor padrão (`() => new Date()`), então em produção não precisa ser
  informado.
- Mensagens de erro mais descritivas (incluem o id e explicam a regra).
- Comentário de cabeçalho com SRP/DIP e as regras de negócio.

Resultado após refatorar:

```
Tests:       9 passed, 9 total
```

## Como reproduzir

```bash
npx jest tests/unit/application/emprestimo
```
