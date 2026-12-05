import { crudService } from './api';
import type { Professor } from '../models/Professor';

export const professorService = crudService<Professor>('/professores');
