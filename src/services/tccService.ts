import { crudService } from './api';
import { alunoService } from './alunoService';
import type { Tcc } from '../models/Tcc';

export const tccService = crudService<Tcc>('/tccs');

// O aluno do usuário logado e o TCC dele (undefined se ainda não cadastrou).
export async function buscarTccDoUsuario(usuarioId: number) {
  const [aluno] = await alunoService.listar(`?usuarioId=${usuarioId}`);
  const [tcc] = await tccService.listar(`?alunoId=${aluno.id}`);
  return { aluno, tcc: tcc as Tcc | undefined };
}
