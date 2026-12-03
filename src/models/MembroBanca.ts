export type PapelBanca = 'PRESIDENTE' | 'AVALIADOR' | 'SUPLENTE';
export type StatusConvite = 'PENDENTE' | 'ACEITO' | 'RECUSADO';

export interface MembroBanca {
  id: number;
  bancaId: number;
  professorId: number;
  papel: PapelBanca;
  statusConvite: StatusConvite;
  respondidoEm?: string;
}

export type NovoMembro = Omit<MembroBanca, 'id' | 'bancaId'>;

export const ehTitular = (membro: MembroBanca): boolean => membro.papel !== 'SUPLENTE';
