import type { Titulacao } from './Professor';

export type PerfilUsuario = 'ALUNO' | 'PROFESSOR' | 'COORDENADOR';

export interface DadosCadastro {
  matricula?: string;
  cursoId?: number;
  siape?: string;
  titulacao?: Titulacao;
  areaAtuacao?: string;
  externo?: boolean;
  instituicaoOrigem?: string;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  criadoEm: string;
  pendente?: boolean; // cadastro feito pela tela de login, aguardando o coordenador
  dadosCadastro?: DadosCadastro | null; // usados para criar o aluno/professor na aprovação
}

/** Primeira letra do nome, ignorando títulos como "Profa. Dra." */
export function inicial(nome: string): string {
  return nome.replace(/\b(Profa?|Dra?|Ma|Me|Esp)\.\s*/g, '').charAt(0).toUpperCase();
}
