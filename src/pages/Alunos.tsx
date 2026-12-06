import Carregando from '../components/Carregando';
import Crud from '../components/Crud';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { alunoService, usuarioService } from '../services/usuarioService';
import { cursoService } from '../services/cursoService';
import { tccService } from '../services/tccService';
import type { Aluno } from '../models/Aluno';
import type { Usuario } from '../models/Usuario';
import { agoraIso } from '../models/formatos';

type Linha = Aluno & { usuario?: Usuario };

export default function Alunos() {
  const { dados, erro, recarregar } = useCarregar(async () => {
    const [alunos, usuarios, cursos] = await Promise.all([alunoService.listar(), usuarioService.listar(), cursoService.listar()]);
    return { usuarios, cursos, linhas: alunos.map((a): Linha => ({ ...a, usuario: usuarios.find((u) => u.id === a.usuarioId) })) };
  });
  const { mensagem, enviando, executar } = useAcao();

  return (
    <Carregando dados={dados} erro={erro}>
      {({ usuarios, cursos, linhas }) => (
        <Crud<Linha>
          titulo="Usuários — Alunos" itens={linhas} mensagem={mensagem} enviando={enviando}
          campos={[
            { name: 'nome', label: 'Nome' }, { name: 'email', label: 'E-mail', type: 'email' },
            { name: 'senha', label: 'Senha (em branco mantém a atual)', type: 'password', opcional: true },
            { name: 'matricula', label: 'Matrícula' },
            { name: 'cursoId', label: 'Curso', type: 'select', options: cursos.map((c) => ({ value: c.id, label: c.nome })) },
          ]}
          colunas={[
            { header: 'Nome', render: (a) => a.usuario?.nome ?? '—' }, { header: 'E-mail', render: (a) => a.usuario?.email ?? '—' },
            { header: 'Matrícula', render: (a) => a.matricula },
            { header: 'Curso', render: (a) => cursos.find((c) => c.id === a.cursoId)?.nome ?? '—' },
          ]}
          paraValores={(a) => ({
            nome: a?.usuario?.nome ?? '', email: a?.usuario?.email ?? '', senha: '',
            matricula: a?.matricula ?? '', cursoId: String(a?.cursoId ?? ''),
          })}
          validar={(v, id) => {
            const erros: Record<string, string> = {};
            const atual = linhas.find((l) => l.id === id);
            const email = String(v.email).trim().toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(email)) erros.email = 'E-mail inválido.';
            else if (usuarios.some((u) => u.email.toLowerCase() === email && u.id !== atual?.usuarioId)) erros.email = 'E-mail já cadastrado.';
            if (linhas.some((l) => l.matricula === String(v.matricula).trim() && l.id !== id)) erros.matricula = 'Matrícula já cadastrada.';
            if (!id && !v.senha) erros.senha = 'Defina uma senha.';
            return erros;
          }}
          onSalvar={(v, linha) => executar(async () => {
            const conta = { nome: String(v.nome).trim(), email: String(v.email).trim().toLowerCase() };
            const dadosAluno = { matricula: String(v.matricula).trim(), cursoId: Number(v.cursoId) };
            if (linha) {
              await usuarioService.atualizar(linha.usuarioId, { ...conta, ...(v.senha ? { senha: String(v.senha) } : {}) });
              await alunoService.atualizar(linha.id, dadosAluno);
            } else {
              const usuario = await usuarioService.criar({ ...conta, senha: String(v.senha), perfil: 'ALUNO', ativo: true, criadoEm: agoraIso() });
              await alunoService.criar({ ...dadosAluno, usuarioId: usuario.id });
            }
            await recarregar();
          }, 'Aluno salvo.')}
          onExcluir={(linha) => void executar(async () => {
            if ((await tccService.listar(`?alunoId=${linha.id}`)).length > 0) throw new Error('O aluno tem TCC vinculado e não pode ser excluído.');
            await alunoService.excluir(linha.id);
            await usuarioService.excluir(linha.usuarioId);
            await recarregar();
          }, 'Aluno excluído.')}
        />
      )}
    </Carregando>
  );
}
