import { crud, request } from './api';
import type { Usuario } from '../models/Usuario';
import type { Aluno } from '../models/Aluno';

export const usuarioService = {
  ...crud<Usuario>('usuarios'),
  async autenticar(email: string, senha: string): Promise<Usuario | undefined> {
    const filtro = new URLSearchParams({ email, senha });
    const [usuario] = await request<Usuario[]>(`/usuarios?${filtro}`);
    return usuario?.ativo ? usuario : undefined;
  },
};

export const alunoService = crud<Aluno>('alunos');
