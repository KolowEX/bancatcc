import { crud, request } from './api';
import type { Usuario } from '../models/Usuario';
import type { Aluno } from '../models/Aluno';

export const usuarioService = {
  ...crud<Usuario>('usuarios'),
  async autenticar(email: string, senha: string): Promise<Usuario | undefined> {
    const filtro = new URLSearchParams({ email, senha });
    const [usuario] = await request<Usuario[]>(`/usuarios?${filtro}`);
    return usuario;
  },
};

const ehPedido = (u: Usuario) => u.pendente === true && u.perfil !== 'COORDENADOR';

// Filtrado aqui porque o JSON Server ignora o filtro quando nenhum registro tem o campo.
export const pedidosPendentes = async () => (await crud<Usuario>('usuarios').listar()).filter(ehPedido);

export const alunoService = crud<Aluno>('alunos');
