import type { ReactNode } from 'react';
import Alert from './Alert';
import Spinner from './Spinner';

interface CarregandoProps<T> {
  dados: T | null;
  erro: string;
  children: (dados: T) => ReactNode;
}

/** Mostra spinner ou erro até os dados chegarem. */
export default function Carregando<T>({ dados, erro, children }: CarregandoProps<T>) {
  if (erro) return <Alert variant="danger">{erro}</Alert>;
  if (dados === null) return <Spinner />;
  return <>{children(dados)}</>;
}
