import { crudService } from './api';
import type { Avaliacao } from '../models/Avaliacao';

export const avaliacaoService = crudService<Avaliacao>('/avaliacoes');
