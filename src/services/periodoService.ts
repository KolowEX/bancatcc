import { crud } from './api';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';

const base = crud<PeriodoLetivo>('periodos');

export const periodoService = {
  ...base,
  /** Período atual: o de descrição mais recente. */
  async atual(): Promise<PeriodoLetivo | undefined> {
    const lista = await base.listar('?_sort=descricao&_order=desc&_limit=1');
    return lista[0];
  },
};
