import { alunoService, usuarioService } from './usuarioService';
import { professorService } from './professorService';
import { tccService } from './tccService';
import { salaService } from './salaService';
import { bancaService } from './bancaService';

/** Carrega as coleções usadas para montar nomes e relacionamentos nas telas. */
export async function carregarBase() {
  const [usuarios, alunos, professores, tccs, salas, bancas] = await Promise.all([
    usuarioService.listar(), alunoService.listar(), professorService.listar(),
    tccService.listar(), salaService.listar(), bancaService.listarComMembros(),
  ]);
  const nomeUsuario = (id?: number) => usuarios.find((u) => u.id === id)?.nome ?? '—';
  const usuarioDoProfessor = (id?: number | null) => professores.find((p) => p.id === id)?.usuarioId;
  const usuarioDoAluno = (id?: number) => alunos.find((a) => a.id === id)?.usuarioId;
  return {
    usuarios, alunos, professores, tccs, salas, bancas,
    usuarioDoProfessor,
    usuarioDoAluno,
    nomeProfessor: (id?: number | null) => nomeUsuario(usuarioDoProfessor(id)),
    nomeAluno: (id?: number) => nomeUsuario(usuarioDoAluno(id)),
  };
}

export type Base = Awaited<ReturnType<typeof carregarBase>>;
