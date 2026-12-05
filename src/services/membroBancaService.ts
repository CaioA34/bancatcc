import { crudService } from './api';
import type { MembroBanca } from '../models/MembroBanca';

export const membroBancaService = crudService<MembroBanca>('/membrosBanca');
