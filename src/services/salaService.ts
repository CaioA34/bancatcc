import { crudService } from './api';
import type { Sala } from '../models/Sala';

export const salaService = crudService<Sala>('/salas');
