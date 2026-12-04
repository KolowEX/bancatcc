import Carregando from '../components/Carregando';
import Crud from '../components/Crud';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { usuarioService } from '../services/usuarioService';
import { disponibilidadeService, professorService } from '../services/professorService';
import { membroService } from '../services/bancaService';
import { tccService } from '../services/tccService';
import type { Professor, Titulacao } from '../models/Professor';
import type { Usuario } from '../models/Usuario';
import { agoraIso } from '../models/formatos';

type Linha = Professor & { usuario?: Usuario };

const TITULACOES: Titulacao[] = ['ESPECIALISTA', 'MESTRE', 'DOUTOR'];

/** RF04 */
export default function Professores() {
  const { dados, erro, recarregar } = useCarregar(async () => {
    const [professores, usuarios] = await Promise.all([professorService.listar(), usuarioService.listar()]);
    return { usuarios, linhas: professores.map((p): Linha => ({ ...p, usuario: usuarios.find((u) => u.id === p.usuarioId) })) };
  });
  const { mensagem, enviando, executar } = useAcao();

  return (
    <Carregando dados={dados} erro={erro}>
      {({ usuarios, linhas }) => (
        <Crud<Linha>
          titulo="Usuários — Professores" itens={linhas} mensagem={mensagem} enviando={enviando}
          campos={[
            { name: 'nome', label: 'Nome (com título)' }, { name: 'email', label: 'E-mail', type: 'email' },
            { name: 'senha', label: 'Senha (em branco mantém a atual)', type: 'password', opcional: true },
            { name: 'siape', label: 'SIAPE' },
            { name: 'titulacao', label: 'Titulação', type: 'select', options: TITULACOES.map((t) => ({ value: t, label: t })) },
            { name: 'areaAtuacao', label: 'Área de atuação' },
            { name: 'externo', label: 'Membro externo à instituição', type: 'checkbox' },
            { name: 'instituicaoOrigem', label: 'Instituição de origem (se externo)', opcional: true },
          ]}
          colunas={[
            { header: 'Nome', render: (p) => p.usuario?.nome ?? '—' }, { header: 'SIAPE', render: (p) => p.siape },
            { header: 'Titulação', render: (p) => p.titulacao }, { header: 'Área', render: (p) => p.areaAtuacao },
            { header: 'Vínculo', render: (p) => (p.externo ? `Externo (${p.instituicaoOrigem})` : 'Interno') },
          ]}
          paraValores={(p) => ({
            nome: p?.usuario?.nome ?? '', email: p?.usuario?.email ?? '', senha: '', siape: p?.siape ?? '',
            titulacao: p?.titulacao ?? '', areaAtuacao: p?.areaAtuacao ?? '', externo: p?.externo ?? false,
            instituicaoOrigem: p?.instituicaoOrigem ?? '',
          })}
          validar={(v, id) => {
            const erros: Record<string, string> = {};
            const atual = linhas.find((l) => l.id === id);
            const email = String(v.email).trim().toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(email)) erros.email = 'E-mail inválido.';
            else if (usuarios.some((u) => u.email.toLowerCase() === email && u.id !== atual?.usuarioId)) erros.email = 'E-mail já cadastrado.';
            if (linhas.some((l) => l.siape === String(v.siape).trim() && l.id !== id)) erros.siape = 'SIAPE já cadastrado.';
            if (!id && !v.senha) erros.senha = 'Defina uma senha.';
            if (v.externo && !String(v.instituicaoOrigem).trim()) erros.instituicaoOrigem = 'Informe a instituição.';
            return erros;
          }}
          onSalvar={(v, linha) => executar(async () => {
            const conta = { nome: String(v.nome).trim(), email: String(v.email).trim().toLowerCase() };
            const dadosProfessor = {
              siape: String(v.siape).trim(), titulacao: v.titulacao as Titulacao, areaAtuacao: String(v.areaAtuacao).trim(),
              externo: Boolean(v.externo), instituicaoOrigem: v.externo ? String(v.instituicaoOrigem).trim() : '',
            };
            if (linha) {
              await usuarioService.atualizar(linha.usuarioId, { ...conta, ...(v.senha ? { senha: String(v.senha) } : {}) });
              await professorService.atualizar(linha.id, dadosProfessor);
            } else {
              const usuario = await usuarioService.criar({ ...conta, senha: String(v.senha), perfil: 'PROFESSOR', ativo: true, criadoEm: agoraIso() });
              await professorService.criar({ ...dadosProfessor, usuarioId: usuario.id });
            }
            await recarregar();
          }, 'Professor salvo.')}
          onExcluir={(linha) => void executar(async () => {
            const [orienta, coorienta, bancas] = await Promise.all([
              tccService.listar(`?orientadorId=${linha.id}`), tccService.listar(`?coorientadorId=${linha.id}`),
              membroService.listar(`?professorId=${linha.id}`),
            ]);
            if (orienta.length + coorienta.length + bancas.length > 0) throw new Error('O professor tem TCCs ou bancas vinculados e não pode ser excluído.');
            for (const d of await disponibilidadeService.listar(`?professorId=${linha.id}`)) await disponibilidadeService.excluir(d.id);
            await professorService.excluir(linha.id);
            await usuarioService.atualizar(linha.usuarioId, { ativo: false });
            await recarregar();
          }, 'Professor excluído.')}
        />
      )}
    </Carregando>
  );
}
