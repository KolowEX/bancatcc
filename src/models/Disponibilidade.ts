export interface Disponibilidade {
  id: number;
  professorId: number;
  inicio: string; // ISO 8601 local
  fim: string;
}

export type NovaDisponibilidade = Omit<Disponibilidade, 'id'>;
