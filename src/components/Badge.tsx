import type { ReactNode } from 'react';

export type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'light';

const CORES: Record<string, BadgeVariant> = {
  EM_ANDAMENTO: 'secondary', APTO_BANCA: 'warning', AGENDADO: 'primary', CONCLUIDO: 'success',
  APROVADO: 'success', APROVADO_COM_RESSALVAS: 'warning', REPROVADO: 'danger',
  SOLICITADA: 'warning', CONFIRMADA: 'primary', REALIZADA: 'success', CANCELADA: 'secondary', REAGENDADA: 'warning',
  PENDENTE: 'warning', APROVADO_ORIENTADOR: 'success', REJEITADO: 'danger', PUBLICADO: 'primary', ACEITO: 'success', RECUSADO: 'danger',
  PRESIDENTE: 'primary', AVALIADOR: 'secondary', SUPLENTE: 'light',
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

/** Sem `variant`, a cor é escolhida a partir do texto do status. */
export default function Badge({ children, variant }: BadgeProps) {
  const cor = variant ?? CORES[String(children)] ?? 'secondary';
  return <span className={`badge text-bg-${cor}`}>{children}</span>;
}
