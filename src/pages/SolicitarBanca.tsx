import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import type { Base } from '../services/dadosService';
import { arquivoService } from '../services/arquivoService';
import { disponibilidadeService } from '../services/professorService';
import { periodoService } from '../services/periodoService';
import { solicitarBanca } from '../services/fluxoService';
import { conflitoDeSala } from '../models/Banca';
import type { ModalidadeBanca } from '../models/Banca';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Disponibilidade } from '../models/Disponibilidade';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import { rotuloSala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { horarioLivre, diasDaJanela, HORARIOS } from '../models/agenda';
import { agoraIso, data, diaMes, hora } from '../models/formatos';

interface Props {
  base: Base;
  tcc: Tcc;
  arquivo: ArquivoTcc;
  periodo: PeriodoLetivo;
  disponibilidades: Disponibilidade[];
  onSalvo: () => Promise<void>;
}

const MODALIDADES: { value: ModalidadeBanca; label: string }[] = [
  { value: 'PRESENCIAL', label: 'Presencial' }, { value: 'REMOTA', label: 'Remota' }, { value: 'HIBRIDA', label: 'Híbrida' },
];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const diaDaSemana = (iso: string) => DIAS_SEMANA[new Date(`${iso.slice(0, 10)}T12:00:00`).getDay()];

function Formulario({ base, tcc, arquivo, periodo, disponibilidades, onSalvo }: Props) {
  const [presidente, setPresidente] = useState(String(tcc.orientadorId));
  const [avaliador1, setAvaliador1] = useState('');
  const [avaliador2, setAvaliador2] = useState('');
  const [suplente, setSuplente] = useState('');
  const [inicio, setInicio] = useState('');
  const [pagina, setPagina] = useState(0);
  const [modalidade, setModalidade] = useState<ModalidadeBanca>('PRESENCIAL');
  const [salaId, setSalaId] = useState('');
  const [link, setLink] = useState('');
  const [duracao, setDuracao] = useState(90);
  const [validar, setValidar] = useState(false);
  const { mensagem, enviando, executar } = useAcao();

  const titulares = [Number(presidente), Number(avaliador1), Number(avaliador2)].filter(Boolean);
  const dias = diasDaJanela(periodo.inicioAgendamento, periodo.fimAgendamento);
  const visiveis = dias.slice(pagina * 4, pagina * 4 + 4);
  const livre = (quando: string) =>
    horarioLivre({ dataHoraInicio: quando, duracaoMinutos: duracao }, titulares, disponibilidades, base.bancas);
  // Se os membros ou a duração mudarem, o horário escolhido pode deixar de valer.
  const escolhido = inicio && titulares.length === 3 && livre(inicio) ? inicio : '';

  const precisaSala = modalidade !== 'REMOTA';
  const precisaLink = modalidade !== 'PRESENCIAL';
  const sala = base.salas.find((s) => s.id === Number(salaId));
  const conflito = escolhido && precisaSala && sala
    ? conflitoDeSala({ salaId: sala.id, dataHoraInicio: escolhido, duracaoMinutos: duracao }, base.bancas)
    : undefined;
  const linkValido = /^https?:\/\/\S+$/.test(link);

  const opcoes = (atual: string) => base.professores
    .filter((p) => String(p.id) === atual || ![presidente, avaliador1, avaliador2, suplente].includes(String(p.id)))
    .map((p) => ({ value: p.id, label: `${base.nomeProfessor(p.id)}${p.id === tcc.orientadorId ? ' (orientador)' : ''}${p.externo ? ` (externo – ${p.instituicaoOrigem})` : ''}` }));

  const fim = escolhido ? new Date(new Date(escolhido).getTime() + duracao * 60_000) : null;

  async function enviar() {
    setValidar(true);
    if (!presidente || !avaliador1 || !avaliador2 || !escolhido || (precisaSala && (!sala || conflito)) || (precisaLink && !linkValido)) return;
    await executar(async () => {
      await solicitarBanca(
        {
          tccId: tcc.id, arquivoAvaliadoId: arquivo.id, salaId: precisaSala ? Number(salaId) : undefined,
          dataHoraInicio: escolhido, duracaoMinutos: duracao, modalidade,
          linkRemoto: precisaLink ? link : undefined, status: 'SOLICITADA', criadoEm: agoraIso(),
        },
        [
          {
            professorId: Number(presidente), papel: 'PRESIDENTE',
            statusConvite: Number(presidente) === tcc.orientadorId ? 'ACEITO' : 'PENDENTE',
          },
          { professorId: Number(avaliador1), papel: 'AVALIADOR', statusConvite: 'PENDENTE' },
          { professorId: Number(avaliador2), papel: 'AVALIADOR', statusConvite: 'PENDENTE' },
          ...(suplente ? [{ professorId: Number(suplente), papel: 'SUPLENTE' as const, statusConvite: 'PENDENTE' as const }] : []),
        ],
      );
      await onSalvo();
    }, 'Solicitação enviada.');
  }

  const avaliador = (nome: string, valor: string, alterar: (v: string) => void) => (
    <Select name={nome} className="flex-grow-1" value={valor} onChange={(e) => alterar(e.target.value)} options={opcoes(valor)}
      placeholder="Selecione um professor…" error={validar && !valor && nome !== 'suplente' ? 'Obrigatório.' : undefined} />
  );

  return (
    <div className="row g-3 align-items-start">
      <div className="col-xl-7">
        {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
        <Card>
          <h2 className="h6 fw-bold">1. Membros da banca</h2>
          {[['presidente', 'PRESIDENTE', presidente, setPresidente] as const,
            ['avaliador1', 'AVALIADOR', avaliador1, setAvaliador1] as const,
            ['avaliador2', 'AVALIADOR', avaliador2, setAvaliador2] as const,
            ['suplente', 'SUPLENTE', suplente, setSuplente] as const].map(([nome, papel, valor, alterar]) => (
            <div key={nome} className="d-flex gap-3 align-items-center py-2 border-bottom">
              <span style={{ width: 90 }}><Badge>{papel}</Badge></span>
              {avaliador(nome, valor, alterar)}
            </div>
          ))}

          <h2 className="h6 fw-bold mt-4">2. Horários com todos os membros disponíveis</h2>
          {titulares.length < 3 ? (
            <p className="text-secondary">Escolha o presidente e os dois avaliadores para ver os horários livres em comum.</p>
          ) : (
            <>
              <div className="row row-cols-4 g-2 text-center">
                {visiveis.map((dia) => (
                  <div key={dia} className="col d-grid gap-2 align-content-start">
                    <strong className="small">{diaDaSemana(dia)} {diaMes(dia)}</strong>
                    {HORARIOS.map((h) => {
                      const quando = `${dia}T${h}:00`;
                      const ok = livre(quando);
                      const estilo = quando === escolhido ? 'btn-primary'
                        : ok ? 'bg-success-subtle border-success-subtle text-success-emphasis' : 'slot indisponivel btn-light border';
                      return (
                        <button key={h} type="button" disabled={!ok} className={`btn ${estilo}`} onClick={() => setInicio(quando)}>{h}</button>
                      );
                    })}
                  </div>
                ))}
              </div>
              {dias.length === 0 && <p className="text-secondary">Não há mais dias úteis na janela de agendamento.</p>}
              <div className="d-flex justify-content-between mt-2">
                <Button size="sm" variant="outline-secondary" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>‹ Anteriores</Button>
                <Button size="sm" variant="outline-secondary" disabled={(pagina + 1) * 4 >= dias.length} onClick={() => setPagina(pagina + 1)}>Próximos ›</Button>
              </div>
              {validar && !escolhido && <div className="invalid-feedback d-block">Escolha um horário livre.</div>}
            </>
          )}
        </Card>
      </div>
      <div className="col-xl-5">
        <Card title="3. Local e modalidade">
          <div className="btn-group w-100 mb-3" role="group">
            {MODALIDADES.map((m) => (
              <Button key={m.value} variant={modalidade === m.value ? 'primary' : 'outline-primary'} onClick={() => setModalidade(m.value)}>{m.label}</Button>
            ))}
          </div>
          {precisaSala && (
            <>
              <Select label="Sala" name="sala" value={salaId} onChange={(e) => setSalaId(e.target.value)} placeholder="Selecione…" className="mb-1"
                options={base.salas.map((s) => ({ value: s.id, label: `${rotuloSala(s)} (${s.capacidade} lugares${s.possuiProjetor ? ', projetor' : ''})` }))}
                error={conflito ? 'Sala ocupada nesse horário.' : validar && !sala ? 'Selecione a sala.' : undefined} />
              {sala && escolhido && !conflito && (
                <div className="small text-success mb-2"><i className="bi bi-check-circle me-1" />Sala livre em {diaMes(escolhido)} às {hora(escolhido)}</div>
              )}
            </>
          )}
          {precisaLink && (
            <Input label="Link da chamada" name="link" type="url" value={link} placeholder="https://…" onChange={(e) => setLink(e.target.value)}
              error={validar && !linkValido ? 'Informe um link começando com http:// ou https://.' : undefined} />
          )}
          <Select label="Duração" name="duracao" value={duracao} onChange={(e) => setDuracao(Number(e.target.value))}
            options={[60, 90, 120].map((v) => ({ value: v, label: `${v} minutos` }))} />
          <div className="bg-light rounded p-3 mb-3">
            <strong>Resumo</strong>
            <div>{escolhido && fim ? `${diaDaSemana(escolhido)}, ${data(escolhido)} · ${hora(escolhido)}–${fim.toTimeString().slice(0, 5)}` : 'Horário não escolhido'}</div>
            <div>{precisaSala ? (sala ? rotuloSala(sala) : 'Sala não escolhida') : 'Sem sala'} · {MODALIDADES.find((m) => m.value === modalidade)!.label}</div>
            <div>{titulares.length} membros{suplente && ' + 1 suplente'}</div>
          </div>
          <Button className="w-100" disabled={enviando} onClick={() => void enviar()}>Enviar solicitação</Button>
          <p className="small text-secondary text-center mt-2 mb-0">Os membros receberão um convite por notificação.</p>
        </Card>
      </div>
    </div>
  );
}

export default function SolicitarBanca() {
  const { usuario } = useAuth();
  const { dados, erro, recarregar } = useCarregar(async () => {
    const base = await carregarBase();
    const aluno = base.alunos.find((a) => a.usuarioId === usuario!.id);
    const tcc = base.tccs.find((t) => t.alunoId === aluno?.id);
    const [arquivos, periodo, disponibilidades] = await Promise.all([
      tcc ? arquivoService.listar(`?tccId=${tcc.id}`) : [], periodoService.atual(), disponibilidadeService.listar(),
    ]);
    return { base, tcc, arquivos, periodo, disponibilidades };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, tcc, arquivos, periodo, disponibilidades }) => {
        const aberta = base.bancas.find((b) => b.tccId === tcc?.id && b.status !== 'CANCELADA' && b.status !== 'REALIZADA');
        const arquivo = arquivos.filter((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR')
          .sort((a, b) => b.versao - a.versao)[0];
        const pronto = tcc?.status === 'APTO_BANCA' && !aberta && arquivo && periodo;
        return (
          <>
            <PageHeader title="Solicitar agendamento de banca"
              subtitle={tcc && `TCC: ${tcc.titulo}${arquivo ? ` · PDF avaliado: v${arquivo.versao}` : ''}`} />
            {aberta ? (
              <Alert variant="success">Banca <Badge>{aberta.status}</Badge> para {data(aberta.dataHoraInicio)} às {hora(aberta.dataHoraInicio)}. <Link to="/">Voltar ao início</Link></Alert>
            ) : pronto ? (
              <Formulario base={base} tcc={tcc} arquivo={arquivo} periodo={periodo} disponibilidades={disponibilidades} onSalvo={recarregar} />
            ) : (
              <Alert variant="warning">A solicitação só é permitida para um TCC APTO_BANCA, com o PDF de pré-banca aprovado. <Link to="/meu-tcc">Ver meu TCC</Link></Alert>
            )}
          </>
        );
      }}
    </Carregando>
  );
}
