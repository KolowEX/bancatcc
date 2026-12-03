import { intervalo, sobrepoe } from './Banca';
import type { Banca, BancaComMembros } from './Banca';
import type { Disponibilidade } from './Disponibilidade';
import { isoData } from './formatos';

export const HORARIOS = ['08:00', '10:00', '14:00'];

/** Dias úteis, a partir de amanhã, dentro da janela de agendamento. */
export function diasDaJanela(inicio: string, fim: string, hoje = new Date()): string[] {
  const amanha = new Date(hoje);
  amanha.setDate(amanha.getDate() + 1);
  const primeiro = inicio > isoData(amanha) ? inicio : isoData(amanha);
  const dias: string[] = [];
  for (const d = new Date(`${primeiro}T12:00:00`); isoData(d) <= fim; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) dias.push(isoData(d));
  }
  return dias;
}

/** RF15: todos os professores têm disponibilidade no horário e nenhuma outra banca nele. */
export function horarioLivre(
  horario: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>,
  professorIds: number[],
  disponibilidades: Disponibilidade[],
  bancas: BancaComMembros[],
): boolean {
  const [inicio, fim] = intervalo(horario);
  return professorIds.every((id) => {
    const informou = disponibilidades.some(
      (d) => d.professorId === id && new Date(d.inicio).getTime() <= inicio && new Date(d.fim).getTime() >= fim,
    );
    const ocupado = bancas.some(
      (b) => b.status !== 'CANCELADA' && b.membrosBanca.some((m) => m.professorId === id) && sobrepoe(horario, b),
    );
    return informou && !ocupado;
  });
}
