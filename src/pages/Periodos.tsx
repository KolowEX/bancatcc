import Carregando from '../components/Carregando';
import Crud from '../components/Crud';
import type { Valores } from '../components/Crud';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import type { NovoPeriodo, PeriodoLetivo } from '../models/PeriodoLetivo';
import { data } from '../models/formatos';

function validar(v: Valores): Record<string, string> {
  const erros: Record<string, string> = {};
  if (v.fimAgendamento < v.inicioAgendamento) erros.fimAgendamento = 'Deve ser depois do início.';
  if (v.prazoEnvioVersaoFinal < v.prazoEnvioPreBanca) erros.prazoEnvioVersaoFinal = 'Deve ser depois do prazo da pré-banca.';
  return erros;
}

/** RF03 */
export default function Periodos() {
  const { dados, erro, recarregar } = useCarregar(() => periodoService.listar());
  const { mensagem, enviando, executar } = useAcao();
  const campos = [
    { name: 'descricao', label: 'Descrição (ex.: 2026-2)' },
    { name: 'inicioAgendamento', label: 'Início do agendamento', type: 'date' as const },
    { name: 'fimAgendamento', label: 'Fim do agendamento', type: 'date' as const },
    { name: 'prazoEnvioPreBanca', label: 'Prazo da pré-banca', type: 'date' as const },
    { name: 'prazoEnvioVersaoFinal', label: 'Prazo da versão final', type: 'date' as const },
  ];

  return (
    <Carregando dados={dados} erro={erro}>
      {(periodos) => (
        <Crud<PeriodoLetivo>
          titulo="Períodos letivos" campos={campos} itens={periodos} mensagem={mensagem} enviando={enviando} validar={validar}
          colunas={[
            { header: 'Período', render: (p) => p.descricao },
            { header: 'Agendamento', render: (p) => `${data(p.inicioAgendamento)} a ${data(p.fimAgendamento)}` },
            { header: 'Pré-banca', render: (p) => data(p.prazoEnvioPreBanca) },
            { header: 'Versão final', render: (p) => data(p.prazoEnvioVersaoFinal) },
          ]}
          paraValores={(p) => Object.fromEntries(campos.map((c) => [c.name, p?.[c.name as keyof NovoPeriodo] ?? '']))}
          onSalvar={(v, periodo) => executar(async () => {
            const novo: NovoPeriodo = {
              descricao: String(v.descricao).trim(),
              inicioAgendamento: String(v.inicioAgendamento), fimAgendamento: String(v.fimAgendamento),
              prazoEnvioPreBanca: String(v.prazoEnvioPreBanca), prazoEnvioVersaoFinal: String(v.prazoEnvioVersaoFinal),
            };
            await (periodo ? periodoService.atualizar(periodo.id, novo) : periodoService.criar(novo));
            await recarregar();
          }, 'Período salvo.')}
          onExcluir={(periodo) => void executar(async () => {
            if ((await tccService.listar(`?periodoId=${periodo.id}`)).length > 0) throw new Error('O período tem TCCs vinculados e não pode ser excluído.');
            await periodoService.excluir(periodo.id);
            await recarregar();
          }, 'Período excluído.')}
        />
      )}
    </Carregando>
  );
}
