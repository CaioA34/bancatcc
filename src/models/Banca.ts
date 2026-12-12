import type { MembroBanca } from './MembroBanca';
import type { Sala } from './Sala';
import type { Tcc } from './Tcc';

export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId: number | null; // nulo quando a banca é remota
  arquivoAvaliadoId: number;
  dataHoraInicio: string;
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  criadoEm: string;
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado'>;

// Banca buscada com ?_expand=tcc&_expand=sala&_embed=membrosBanca.
export type BancaDetalhada = Banca & { tcc: Tcc; sala?: Sala; membrosBanca: MembroBanca[] };

const fimDa = (b: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>) =>
  new Date(b.dataHoraInicio).getTime() + b.duracaoMinutos * 60000;

export function temConflitoDeSala(
  nova: Pick<Banca, 'salaId' | 'dataHoraInicio' | 'duracaoMinutos'> & { id?: number },
  bancas: Banca[],
) {
  if (nova.salaId === null) return false;
  const inicio = new Date(nova.dataHoraInicio).getTime();
  return bancas.some((b) =>
    b.id !== nova.id && b.salaId === nova.salaId && b.status !== 'CANCELADA'
    && new Date(b.dataHoraInicio).getTime() < fimDa(nova) && inicio < fimDa(b));
}
