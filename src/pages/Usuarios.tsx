import { useState } from 'react';
import Button from '../components/Button';
import Alunos from './Alunos';
import Professores from './Professores';
import Coordenadores from './Coordenadores';
import Solicitacoes from './Solicitacoes';

const ABAS = { Solicitações: Solicitacoes, Alunos, Professores, Coordenadores };
type Aba = keyof typeof ABAS;

/** O coordenador cadastra os usuários de todos os perfis. */
export default function Usuarios() {
  const [aba, setAba] = useState<Aba>('Solicitações');
  const Pagina = ABAS[aba];
  return (
    <>
      <div className="btn-group mb-3" role="group">
        {(Object.keys(ABAS) as Aba[]).map((nome) => (
          <Button key={nome} variant={nome === aba ? 'primary' : 'outline-primary'} onClick={() => setAba(nome)}>{nome}</Button>
        ))}
      </div>
      <Pagina key={aba} />
    </>
  );
}
