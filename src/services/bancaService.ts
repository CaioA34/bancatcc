import { crudService } from './api';
import type { Banca } from '../models/Banca';

export const bancaService = crudService<Banca>('/bancas');
