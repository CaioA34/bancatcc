import { request } from './api';
import type { Usuario } from '../models/Usuario';

export const authService = {
  async login(email: string, senha: string) {
    const usuarios = await request<Usuario[]>(
      `/usuarios?email=${encodeURIComponent(email)}&senha=${encodeURIComponent(senha)}`,
    );
    const usuario = usuarios.find((u) => u.ativo);
    if (usuario) localStorage.setItem('usuario', JSON.stringify(usuario));
    return usuario;
  },
  usuarioLogado: (): Usuario | null => JSON.parse(localStorage.getItem('usuario') ?? 'null'),
  sair: () => localStorage.removeItem('usuario'),
};
