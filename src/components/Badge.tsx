import type { ReactNode } from 'react';

const cores: Record<string, string> = {
  EM_ANDAMENTO: 'secondary', APTO_BANCA: 'warning', AGENDADO: 'primary', CONCLUIDO: 'dark',
  APROVADO: 'success', APROVADO_COM_RESSALVAS: 'info', REPROVADO: 'danger',
  PENDENTE: 'secondary', APROVADO_ORIENTADOR: 'success', REJEITADO: 'danger', PUBLICADO: 'dark',
  SOLICITADA: 'warning', CONFIRMADA: 'primary', REALIZADA: 'success', CANCELADA: 'dark', REAGENDADA: 'info',
  PRESIDENTE: 'primary', AVALIADOR: 'secondary', SUPLENTE: 'light',
};

interface BadgeProps {
  children: ReactNode;
  variant?: string;
}

export default function Badge({ children, variant }: BadgeProps) {
  return <span className={`badge text-bg-${variant ?? cores[String(children)] ?? 'secondary'}`}>{children}</span>;
}
