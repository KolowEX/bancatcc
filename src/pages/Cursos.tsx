import Carregando from '../components/Carregando';
import Crud from '../components/Crud';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { cursoService } from '../services/cursoService';
import { alunoService, usuarioService } from '../services/usuarioService';
import type { Curso } from '../models/Curso';

export default function Cursos() {
  const { dados, erro, recarregar } = useCarregar(async () => {
    const [cursos, coordenadores] = await Promise.all([cursoService.listar(), usuarioService.listar('?perfil=COORDENADOR')]);
    return { cursos, coordenadores };
  });
  const { mensagem, enviando, executar } = useAcao();

  return (
    <Carregando dados={dados} erro={erro}>
      {({ cursos, coordenadores }) => (
        <Crud<Curso>
          titulo="Cursos" itens={cursos} mensagem={mensagem} enviando={enviando}
          campos={[
            { name: 'nome', label: 'Nome' }, { name: 'codigo', label: 'Código' },
            { name: 'coordenadorId', label: 'Coordenador', type: 'select', options: coordenadores.map((u) => ({ value: u.id, label: u.nome })) },
          ]}
          colunas={[
            { header: 'Nome', render: (c) => c.nome }, { header: 'Código', render: (c) => c.codigo },
            { header: 'Coordenador', render: (c) => coordenadores.find((u) => u.id === c.coordenadorId)?.nome ?? '—' },
          ]}
          paraValores={(c) => ({ nome: c?.nome ?? '', codigo: c?.codigo ?? '', coordenadorId: String(c?.coordenadorId ?? '') })}
          validar={(v, id): Record<string, string> =>
            cursos.some((c) => c.codigo.toLowerCase() === String(v.codigo).trim().toLowerCase() && c.id !== id)
              ? { codigo: 'Código já cadastrado.' } : {}}
          onSalvar={(v, curso) => executar(async () => {
            const novo = { nome: String(v.nome).trim(), codigo: String(v.codigo).trim(), coordenadorId: Number(v.coordenadorId) };
            await (curso ? cursoService.atualizar(curso.id, novo) : cursoService.criar(novo));
            await recarregar();
          }, 'Curso salvo.')}
          onExcluir={(curso) => void executar(async () => {
            if ((await alunoService.listar(`?cursoId=${curso.id}`)).length > 0) throw new Error('O curso tem alunos vinculados e não pode ser excluído.');
            await cursoService.excluir(curso.id);
            await recarregar();
          }, 'Curso excluído.')}
        />
      )}
    </Carregando>
  );
}
