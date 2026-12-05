import { crudService } from './api';
import type { Periodo } from '../models/Periodo';

export const periodoService = crudService<Periodo>('/periodos');
