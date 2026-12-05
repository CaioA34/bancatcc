const BASE_URL = 'http://localhost:3001';

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const resp = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) throw new Error(`Erro ${resp.status} em ${path}`);
  return resp.json() as Promise<T>;
}

export function crudService<T extends { id: number }>(caminho: string) {
  return {
    listar: <R = T>(query = '') => request<R[]>(`${caminho}${query}`),
    buscarPorId: (id: number) => request<T>(`${caminho}/${id}`),
    criar: (dados: Omit<T, 'id'>) => request<T>(caminho, { method: 'POST', body: JSON.stringify(dados) }),
    atualizar: (id: number, dados: Partial<T>) =>
      request<T>(`${caminho}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
    excluir: (id: number) => request<void>(`${caminho}/${id}`, { method: 'DELETE' }),
  };
}
