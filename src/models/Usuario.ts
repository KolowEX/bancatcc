export type PerfilUsuario = 'ALUNO' | 'PROFESSOR' | 'COORDENADOR';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  criadoEm: string;
}

/** Primeira letra do nome, ignorando títulos como "Profa. Dra." */
export function inicial(nome: string): string {
  return nome.replace(/\b(Profa?|Dra?|Ma|Me|Esp)\.\s*/g, '').charAt(0).toUpperCase();
}
