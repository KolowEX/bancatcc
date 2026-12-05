import type { Avaliacao } from './Avaliacao';
import type { MembroBanca } from './MembroBanca';

export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId?: number; // ausente quando remota (null quebra o DELETE do JSON Server)
  arquivoAvaliadoId: number;
  dataHoraInicio: string; // ISO 8601, ex.: "2026-11-25T10:00:00"
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm: string;
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado' | 'prazoCorrecoes'>;

type Horario = Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>;

export function intervalo(banca: Horario): [number, number] {
  const inicio = new Date(banca.dataHoraInicio).getTime();
  return [inicio, inicio + banca.duracaoMinutos * 60_000];
}

export function sobrepoe(a: Horario, b: Horario): boolean {
  const [inicioA, fimA] = intervalo(a);
  const [inicioB, fimB] = intervalo(b);
  return inicioA < fimB && inicioB < fimA;
}

/** RF11: banca que ocupa a mesma sala em horário sobreposto. */
export function conflitoDeSala(
  nova: Horario & { salaId?: number },
  bancas: Banca[],
  ignorarId?: number,
): Banca | undefined {
  if (!nova.salaId) return undefined;
  return bancas.find(
    (b) => b.id !== ignorarId && b.status !== 'CANCELADA' && b.salaId === nova.salaId && sobrepoe(nova, b),
  );
}

/** RF14: média dos titulares (as avaliações recebidas já devem ser só deles). */
export function calcularNotaFinal(avaliacoes: Avaliacao[]): number {
  if (avaliacoes.length === 0) return 0;
  const media = avaliacoes.reduce((soma, a) => soma + a.nota, 0) / avaliacoes.length;
  return Math.round(media * 100) / 100;
}

export function calcularResultado(avaliacoes: Avaliacao[]): ResultadoBanca {
  const media = avaliacoes.reduce((soma, a) => soma + a.nota, 0) / (avaliacoes.length || 1);
  // 6 casas eliminam o erro de ponto flutuante sem aprovar médias abaixo de 6.
  if (Number(media.toFixed(6)) < 6) return 'REPROVADO';
  return avaliacoes.some((a) => a.exigeCorrecoes) ? 'APROVADO_COM_RESSALVAS' : 'APROVADO';
}

export type BancaComMembros = Banca & { membrosBanca: MembroBanca[] };
