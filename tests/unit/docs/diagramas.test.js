/**
 * Garante que os diagramas em docs/ continuam coerentes com o código.
 * Se uma classe ou método for renomeado/removido sem atualizar o diagrama, o teste falha.
 */
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '../../..');
const SRC = path.join(RAIZ, 'src');

function arquivosJs(pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = path.join(pasta, item.name);
    if (item.isDirectory()) return arquivosJs(caminho);
    return item.name.endsWith('.js') ? [caminho] : [];
  });
}

const codigo = arquivosJs(SRC)
  .map((arquivo) => fs.readFileSync(arquivo, 'utf8'))
  .join('\n');

function blocoMermaid(arquivo) {
  // Normaliza CRLF → LF para o teste funcionar em qualquer configuração de Git.
  const texto = fs.readFileSync(path.join(RAIZ, 'docs', arquivo), 'utf8').replace(/\r\n/g, '\n');
  return [...texto.matchAll(/```mermaid\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
}

/** Lê "class Nome { ... }" e "class Nome" do classDiagram. */
function classesDoDiagrama(mermaid) {
  const classes = new Map();
  for (const [, nome, corpo] of mermaid.matchAll(/^\s*class (\w+)(?: \{([\s\S]*?)\})?\s*$/gm)) {
    const linhas = (corpo || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    classes.set(nome, {
      estereotipo: linhas.find((l) => l.startsWith('<<')),
      metodos: linhas.filter((l) => /^[+-]\w+\(/.test(l)).map((l) => l.match(/^[+-](\w+)\(/)[1]),
      valoresEnum: linhas.filter((l) => /^[A-Z_]+$/.test(l)),
    });
  }
  return classes;
}

describe('Diagrama de classes × código', () => {
  const classes = classesDoDiagrama(blocoMermaid('diagrama-classes.md'));

  it('descreve as entidades e as classes dos padrões', () => {
    expect([...classes.keys()]).toEqual(
      expect.arrayContaining([
        'Livro',
        'Usuario',
        'Emprestimo',
        'PrazoDevolucaoStrategy',
        'EmprestimoFactory',
        'Database',
        'EmprestimoRepository',
      ]),
    );
  });

  describe.each([...classes.entries()])('%s', (nome, { estereotipo, metodos, valoresEnum }) => {
    it('existe no código', () => {
      const definicao =
        estereotipo === '<<enumeration>>'
          ? new RegExp(`const ${nome} = Object\\.freeze`)
          : new RegExp(`class ${nome}\\b`);
      expect(codigo).toMatch(definicao);
    });

    if (metodos.length > 0) {
      it.each(metodos)('possui o método %s()', (metodo) => {
        expect(codigo).toMatch(new RegExp(`(^|\\s)(static |async |get )*${metodo}\\(`, 'm'));
      });
    }

    if (valoresEnum.length > 0) {
      it.each(valoresEnum)('possui o valor %s', (valor) => {
        expect(codigo).toContain(`${valor}: '${valor}'`);
      });
    }
  });
});

describe('Diagrama de arquitetura × código', () => {
  const mermaid = blocoMermaid('diagrama-arquitetura.md');

  it.each(['interfaces', 'application', 'domain', 'infrastructure'])(
    'a camada %s existe em src/',
    (camada) => {
      expect(mermaid).toContain(`${camada}/`);
      expect(fs.existsSync(path.join(SRC, camada))).toBe(true);
    },
  );

  it('cita todos os controllers existentes', () => {
    const controllers = fs
      .readdirSync(path.join(SRC, 'interfaces/controllers'))
      .map((f) => f.replace('.js', ''));
    for (const controller of controllers) {
      expect(mermaid).toContain(controller);
    }
  });

  it('cita todos os repositórios Prisma existentes', () => {
    const repositorios = fs
      .readdirSync(path.join(SRC, 'infrastructure/repositories'))
      .map((f) => f.replace('Repository.js', ''));
    for (const repositorio of repositorios) {
      expect(mermaid).toContain(repositorio);
    }
  });

  it('cita todos os casos de uso existentes', () => {
    for (const modulo of ['livro', 'usuario', 'emprestimo']) {
      const casos = fs.readdirSync(path.join(SRC, 'application/useCases', modulo));
      for (const arquivo of casos) {
        // Ex: CriarLivroUseCase.js → "Criar"; ListarEmprestimosDoUsuarioUseCase.js → "ListarEmprestimosDoUsuario"
        const verbo = arquivo.replace('UseCase.js', '').match(/^[A-Z][a-z]+/)[0];
        expect(mermaid).toMatch(new RegExp(`useCases/${modulo}/<br/>[^"]*${verbo}`));
      }
    }
  });
});
