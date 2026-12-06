import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Usuario } from './models/Usuario';
import { usuarioService } from './services/usuarioService';

interface AuthContexto {
  usuario: Usuario | null;
  entrar: (email: string, senha: string, lembrar: boolean) => Promise<void>;
  sair: () => void;
}

const Contexto = createContext<AuthContexto | null>(null);
const CHAVE = 'bancatcc.usuario';

function lerSessao(): Usuario | null {
  const salvo = localStorage.getItem(CHAVE) ?? sessionStorage.getItem(CHAVE);
  try {
    return salvo ? (JSON.parse(salvo) as Usuario) : null;
  } catch {
    return null; // sessão corrompida: pede o login novamente
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(lerSessao);

  async function entrar(email: string, senha: string, lembrar: boolean) {
    const encontrado = await usuarioService.autenticar(email, senha);
    if (encontrado?.pendente) throw new Error('Seu cadastro ainda aguarda a aprovação do coordenador.');
    if (!encontrado?.ativo) throw new Error('E-mail ou senha inválidos.');
    const sessao = { ...encontrado, senha: '' };
    (lembrar ? localStorage : sessionStorage).setItem(CHAVE, JSON.stringify(sessao));
    setUsuario(sessao);
  }

  function sair() {
    localStorage.removeItem(CHAVE);
    sessionStorage.removeItem(CHAVE);
    setUsuario(null);
  }

  return <Contexto.Provider value={{ usuario, entrar, sair }}>{children}</Contexto.Provider>;
}

export function useAuth(): AuthContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error('useAuth precisa estar dentro de AuthProvider');
  return contexto;
}
