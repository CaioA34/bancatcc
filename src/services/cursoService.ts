import { crudService } from './api';
import type { Curso } from '../models/Curso';

export const cursoService = crudService<Curso>('/cursos');
