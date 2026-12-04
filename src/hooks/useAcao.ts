import { useState } from 'react';

export interface Mensagem {
  tipo: 'success' | 'danger';
  texto: string;
}

/** Executa uma gravação com indicador de envio e mensagem de sucesso ou erro. */
export function useAcao() {
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function executar(acao: () => Promise<unknown>, sucesso: string): Promise<boolean> {
    setEnviando(true);
    setMensagem(null);
    try {
      await acao();
      setMensagem({ tipo: 'success', texto: sucesso });
      return true;
    } catch (e) {
      setMensagem({ tipo: 'danger', texto: e instanceof Error ? e.message : 'Erro inesperado' });
      return false;
    } finally {
      setEnviando(false);
    }
  }

  return { mensagem, enviando, executar };
}
