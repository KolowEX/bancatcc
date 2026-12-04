import { useCallback, useEffect, useState } from 'react';

/** Busca dados ao montar a tela e permite recarregar depois de uma alteração. */
export function useCarregar<T>(buscar: () => Promise<T>) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState('');

  // `buscar` muda a cada render; a tela só recarrega quando chamamos recarregar().
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recarregar = useCallback(async () => {
    try {
      setDados(await buscar());
      setErro('');
    } catch (e) {
      setErro(e instanceof Error ? `${e.message}. A API está rodando (npm run api)?` : 'Erro inesperado');
    }
  }, []);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  return { dados, erro, recarregar };
}
