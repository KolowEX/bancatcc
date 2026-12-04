const BASE_URL = 'http://localhost:3001';

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const resp = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!resp.ok) throw new Error(`Erro ${resp.status} em ${path}`);
  return resp.json() as Promise<T>;
}

/** CRUD genérico de uma coleção do JSON Server. */
export function crud<T extends { id: number }>(recurso: string) {
  return {
    listar: (filtro = '') => request<T[]>(`/${recurso}${filtro}`),
    buscarPorId: (id: number) => request<T>(`/${recurso}/${id}`),
    criar: (dados: Omit<T, 'id'>) => request<T>(`/${recurso}`, { method: 'POST', body: JSON.stringify(dados) }),
    atualizar: (id: number, dados: Partial<T>) =>
      request<T>(`/${recurso}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
    excluir: (id: number) => request<void>(`/${recurso}/${id}`, { method: 'DELETE' }),
  };
}
