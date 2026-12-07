/**
 * GRASP Controller: recebe as requisições HTTP de empréstimos e delega aos casos de uso.
 * As regras (limite de 3, atraso, prazo por tipo) ficam nos casos de uso e no domínio.
 */
class EmprestimoController {
  constructor({ criarEmprestimo, listarEmprestimos, buscarEmprestimo, devolverEmprestimo }) {
    this.criarEmprestimo = criarEmprestimo;
    this.listarEmprestimos = listarEmprestimos;
    this.buscarEmprestimo = buscarEmprestimo;
    this.devolverEmprestimo = devolverEmprestimo;
  }

  listar = async (req, res) => {
    res.status(200).json(await this.listarEmprestimos.execute(req.validated.query));
  };

  buscar = async (req, res) => {
    res.status(200).json(await this.buscarEmprestimo.execute(req.validated.params.id));
  };

  criar = async (req, res) => {
    const emprestimo = await this.criarEmprestimo.execute(req.validated.body);
    res.status(201).location(`/emprestimos/${emprestimo.id}`).json(emprestimo);
  };

  devolver = async (req, res) => {
    res.status(200).json(await this.devolverEmprestimo.execute(req.validated.params.id));
  };
}

module.exports = EmprestimoController;
