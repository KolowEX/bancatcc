import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Indicador from '../components/Indicador';
import PageHeader from '../components/PageHeader';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { arquivoService } from '../services/arquivoService';
import { periodoService } from '../services/periodoService';
import { notificacaoService } from '../services/notificacaoService';
import type { StatusTcc } from '../models/Tcc';
import { data, dataHora, diaMes, nota } from '../models/formatos';

const PASSOS = ['TCC cadastrado', 'PDF pré-banca aprovado', 'Solicitar banca', 'Defesa', 'Versão final'];
const CONCLUIDOS: Record<StatusTcc, number> = {
  EM_ANDAMENTO: 1, APTO_BANCA: 2, AGENDADO: 3, REPROVADO: 3, APROVADO: 4, APROVADO_COM_RESSALVAS: 4, CONCLUIDO: 5,
};

export default function PainelAluno() {
  const { usuario } = useAuth();
  const { dados, erro } = useCarregar(async () => {
    const base = await carregarBase();
    const aluno = base.alunos.find((a) => a.usuarioId === usuario!.id);
    const tcc = base.tccs.find((t) => t.alunoId === aluno?.id);
    const [arquivos, periodo, avisos] = await Promise.all([
      tcc ? arquivoService.listar(`?tccId=${tcc.id}`) : [],
      periodoService.atual(),
      notificacaoService.doUsuario(usuario!.id),
    ]);
    return { base, tcc, arquivos, periodo, avisos };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, tcc, arquivos, periodo, avisos }) => {
        const banca = base.bancas.filter((b) => b.tccId === tcc?.id && b.status !== 'CANCELADA').at(-1);
        const preBanca = arquivos.filter((a) => a.tipo === 'PRE_BANCA').sort((a, b) => b.versao - a.versao)[0];
        // Com uma solicitação em aberto, o passo "Solicitar banca" já foi cumprido.
        const feitos = tcc ? Math.max(CONCLUIDOS[tcc.status], banca ? 3 : 0) : 0;
        return (
          <>
            <PageHeader title={`Olá, ${usuario!.nome.split(' ')[0]}`} subtitle="Acompanhe o andamento do seu TCC." />
            {!tcc ? (
              <Alert variant="info">Você ainda não cadastrou seu TCC. <Link to="/meu-tcc">Cadastrar agora</Link></Alert>
            ) : (
              <Card className="mb-3">
                <div className="d-flex justify-content-between gap-2 flex-wrap">
                  <div>
                    <div className="small text-secondary">Meu TCC</div>
                    <h2 className="h5 fw-bold mb-1">{tcc.titulo}</h2>
                    <div className="small text-secondary">
                      Orientador: {base.nomeProfessor(tcc.orientadorId)}
                      {tcc.coorientadorId && ` · Coorientador(a): ${base.nomeProfessor(tcc.coorientadorId)}`}
                    </div>
                  </div>
                  <div><Badge>{tcc.status}</Badge></div>
                </div>
                <hr />
                <ol className="list-unstyled d-flex justify-content-between text-center mb-0 gap-2">
                  {PASSOS.map((passo, i) => {
                    const cor = i < feitos ? 'text-bg-success' : i === feitos ? 'text-bg-primary' : 'bg-light border';
                    return (
                      <li key={passo}>
                        <span className={`passo rounded-circle d-inline-flex align-items-center justify-content-center fw-bold ${cor}`}>
                          {i < feitos ? <i className="bi bi-check-lg" /> : i + 1}
                        </span>
                        <div className={`small mt-2 ${i === feitos ? 'fw-bold' : i > feitos ? 'text-secondary' : ''}`}>{passo}</div>
                      </li>
                    );
                  })}
                </ol>
              </Card>
            )}

            {banca && (
              <Alert variant="info">
                Banca <Badge>{banca.status}</Badge> em {dataHora(banca.dataHoraInicio)}.
                {banca.resultado && (
                  <> Resultado: <Badge>{banca.resultado}</Badge> (nota {nota(banca.notaFinal ?? 0)}). <Link to={`/bancas/${banca.id}/ata`}>Ver ata</Link></>
                )}
              </Alert>
            )}

            {periodo && (
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <Card className="h-100">
                    <div className="small text-secondary">Prazo pré-banca</div>
                    <div className="fs-3 fw-bold">{data(periodo.prazoEnvioPreBanca)}</div>
                    {preBanca
                      ? <div className="small text-success"><i className="bi bi-check-circle me-1" />PDF enviado (v{preBanca.versao})</div>
                      : <div className="small text-secondary">PDF ainda não enviado</div>}
                  </Card>
                </div>
                <div className="col-md-4">
                  <Card className="h-100">
                    <div className="small text-secondary">Janela de agendamento</div>
                    <div className="fs-3 fw-bold">{diaMes(periodo.inicioAgendamento)} – {diaMes(periodo.fimAgendamento)}</div>
                    {tcc?.status === 'APTO_BANCA' && (!banca || banca.status === 'REALIZADA') &&
                      <Link className="btn btn-primary btn-sm" to="/solicitar-banca">Solicitar banca</Link>}
                  </Card>
                </div>
                <div className="col-md-4">
                  <Card className="h-100">
                    <div className="small text-secondary">Prazo versão final</div>
                    <div className="fs-3 fw-bold">{data(periodo.prazoEnvioVersaoFinal)}</div>
                    <div className="small text-secondary">Após a defesa</div>
                  </Card>
                </div>
              </div>
            )}

            <div className="row g-3 mb-3">
              {(['SOLICITADA', 'CONFIRMADA', 'REALIZADA'] as const).map((s) => (
                <Indicador key={s} rotulo={`Bancas ${s.toLowerCase()}s`}
                  valor={base.bancas.filter((b) => b.tccId === tcc?.id && b.status === s).length} />
              ))}
            </div>

            <Card title="Notificações recentes">
              {avisos.length === 0 && <p className="text-secondary mb-0">Nenhuma notificação.</p>}
              <ul className="list-group list-group-flush">
                {avisos.slice(0, 3).map((n) => (
                  <li key={n.id} className="list-group-item d-flex justify-content-between px-0 gap-2">
                    <span><i className="bi bi-check-circle text-success me-2" />{n.mensagem}</span>
                    <small className="text-secondary text-nowrap">{dataHora(n.enviadaEm)}</small>
                  </li>
                ))}
              </ul>
            </Card>
          </>
        );
      }}
    </Carregando>
  );
}
