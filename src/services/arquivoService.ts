import { crudService } from './api';
import type { ArquivoTcc } from '../models/ArquivoTcc';

export const arquivoService = crudService<ArquivoTcc>('/arquivos');
