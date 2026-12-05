import { crudService } from './api';
import type { Tcc } from '../models/Tcc';

export const tccService = crudService<Tcc>('/tccs');
