import { crudService } from './api';
import type { Aluno } from '../models/Aluno';

export const alunoService = crudService<Aluno>('/alunos');
