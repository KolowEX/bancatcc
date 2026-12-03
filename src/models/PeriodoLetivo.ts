export interface PeriodoLetivo {
  id: number;
  descricao: string;
  inicioAgendamento: string; // AAAA-MM-DD
  fimAgendamento: string;
  prazoEnvioPreBanca: string;
  prazoEnvioVersaoFinal: string;
}

export type NovoPeriodo = Omit<PeriodoLetivo, 'id'>;
