import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean; // precisa para APROVADO_COM_RESSALVAS
  registradaEm: string;
}

export function calcularResultado(avaliacoes: Avaliacao[]): { notaFinal: number; resultado: ResultadoBanca } {
  const notaFinal = Math.round((avaliacoes.reduce((soma, a) => soma + a.nota, 0) / avaliacoes.length) * 100) / 100;
  
  const resultado: ResultadoBanca = notaFinal < 6 ? 'REPROVADO' : avaliacoes.some((a) => a.exigeCorrecoes) ? 'APROVADO_COM_RESSALVAS' : 'APROVADO';
  return { notaFinal, resultado };
}
