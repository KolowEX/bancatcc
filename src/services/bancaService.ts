import { crud, request } from './api';
import type { Banca, BancaComMembros } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import type { Avaliacao } from '../models/Avaliacao';
import type { AtaBanca } from '../models/AtaBanca';

export const bancaService = {
  ...crud<Banca>('bancas'),
  listarComMembros: () => request<BancaComMembros[]>('/bancas?_embed=membrosBanca'),
};

export const membroService = crud<MembroBanca>('membrosBanca');
export const avaliacaoService = crud<Avaliacao>('avaliacoes');
export const ataService = crud<AtaBanca>('atas');
