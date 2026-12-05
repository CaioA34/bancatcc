import { crudService } from './api';
import type { Usuario } from '../models/Usuario';

export const usuarioService = crudService<Usuario>('/usuarios');
