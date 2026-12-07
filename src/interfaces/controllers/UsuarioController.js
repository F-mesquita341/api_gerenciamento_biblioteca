/**
 * GRASP Controller: recebe as requisições HTTP de usuários e delega aos casos de uso.
 * Não contém regra de negócio.
 */
class UsuarioController {
  constructor({
    criarUsuario,
    listarUsuarios,
    buscarUsuario,
    atualizarUsuario,
    removerUsuario,
    listarEmprestimosDoUsuario,
  }) {
    this.criarUsuario = criarUsuario;
    this.listarUsuarios = listarUsuarios;
    this.buscarUsuario = buscarUsuario;
    this.atualizarUsuario = atualizarUsuario;
    this.removerUsuario = removerUsuario;
    this.listarEmprestimosDoUsuario = listarEmprestimosDoUsuario;
  }

  listar = async (req, res) => {
    res.status(200).json(await this.listarUsuarios.execute(req.validated.query));
  };

  buscar = async (req, res) => {
    res.status(200).json(await this.buscarUsuario.execute(req.validated.params.id));
  };

  criar = async (req, res) => {
    const usuario = await this.criarUsuario.execute(req.validated.body);
    res.status(201).location(`/usuarios/${usuario.id}`).json(usuario);
  };

  atualizar = async (req, res) => {
    const { params, body } = req.validated;
    res.status(200).json(await this.atualizarUsuario.execute(params.id, body));
  };

  remover = async (req, res) => {
    await this.removerUsuario.execute(req.validated.params.id);
    res.status(204).end();
  };

  listarEmprestimos = async (req, res) => {
    const { params, query } = req.validated;
    res.status(200).json(await this.listarEmprestimosDoUsuario.execute(params.id, query));
  };
}

module.exports = UsuarioController;
