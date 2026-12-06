import { useAuth } from '../auth';
import Carregando from '../components/Carregando';
import Crud from '../components/Crud';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { usuarioService } from '../services/usuarioService';
import { cursoService } from '../services/cursoService';
import type { Usuario } from '../models/Usuario';
import { agoraIso } from '../models/formatos';

export default function Coordenadores() {
  const { usuario: logado } = useAuth();
  const { dados, erro, recarregar } = useCarregar(() => usuarioService.listar());
  const { mensagem, enviando, executar } = useAcao();

  return (
    <Carregando dados={dados} erro={erro}>
      {(usuarios) => (
        <Crud<Usuario>
          titulo="Usuários — Coordenadores" mensagem={mensagem} enviando={enviando}
          itens={usuarios.filter((u) => u.perfil === 'COORDENADOR')}
          campos={[
            { name: 'nome', label: 'Nome' }, { name: 'email', label: 'E-mail', type: 'email' },
            { name: 'senha', label: 'Senha (em branco mantém a atual)', type: 'password', opcional: true },
          ]}
          colunas={[{ header: 'Nome', render: (u) => u.nome }, { header: 'E-mail', render: (u) => u.email }]}
          paraValores={(u) => ({ nome: u?.nome ?? '', email: u?.email ?? '', senha: '' })}
          validar={(v, id) => {
            const erros: Record<string, string> = {};
            const email = String(v.email).trim().toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(email)) erros.email = 'E-mail inválido.';
            else if (usuarios.some((u) => u.email.toLowerCase() === email && u.id !== id)) erros.email = 'E-mail já cadastrado.';
            if (!id && !v.senha) erros.senha = 'Defina uma senha.';
            return erros;
          }}
          onSalvar={(v, atual) => executar(async () => {
            const conta = { nome: String(v.nome).trim(), email: String(v.email).trim().toLowerCase() };
            if (atual) {
              await usuarioService.atualizar(atual.id, { ...conta, ...(v.senha ? { senha: String(v.senha) } : {}) });
            } else {
              await usuarioService.criar({ ...conta, senha: String(v.senha), perfil: 'COORDENADOR', ativo: true, criadoEm: agoraIso() });
            }
            await recarregar();
          }, 'Coordenador salvo.')}
          onExcluir={(u) => void executar(async () => {
            if (u.id === logado!.id) throw new Error('Você não pode excluir o próprio usuário.');
            if ((await cursoService.listar(`?coordenadorId=${u.id}`)).length > 0) throw new Error('Este coordenador está vinculado a um curso.');
            await usuarioService.excluir(u.id);
            await recarregar();
          }, 'Coordenador excluído.')}
        />
      )}
    </Carregando>
  );
}
