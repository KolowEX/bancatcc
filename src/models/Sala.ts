export interface Sala {
  id: number;
  nome: string;
  bloco: string;
  capacidade: number;
  possuiProjetor: boolean;
}

export type NovaSala = Omit<Sala, 'id'>;

export const rotuloSala = (sala: Sala): string => `Bloco ${sala.bloco} – ${sala.nome}`;
