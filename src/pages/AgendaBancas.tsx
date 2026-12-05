import { useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Indicador from '../components/Indicador';
import Input from '../components/Input';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import Table from '../components/Table';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import type { Base } from '../services/dadosService';
import { periodoService } from '../services/periodoService';
import { cancelarBanca, confirmarBanca, reagendarBanca } from '../services/fluxoService';
import { conflitoDeSala } from '../models/Banca';
import type { BancaComMembros, StatusBanca } from '../models/Banca';
import { ehTitular } from '../models/MembroBanca';
import { rotuloSala } from '../models/Sala';
import { dataHora, diaMes, hora } from '../models/formatos';

const STATUS: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA', 'REALIZADA', 'CANCELADA'];
const ABERTAS: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA'];

interface ReagendarProps {
  base: Base;
  banca: BancaComMembros;
  onConfirmar: (dataHoraInicio: string, salaId?: number) => void;
  enviando: boolean;
}

function Reagendar({ base, banca, onConfirmar, enviando }: ReagendarProps) {
  const [quando, setQuando] = useState(banca.dataHoraInicio.slice(0, 16));
  const [salaId, setSalaId] = useState(String(banca.salaId ?? ''));
  const sala = banca.modalidade === 'REMOTA' || !salaId ? undefined : Number(salaId);
  const conflito = quando && conflitoDeSala({ ...banca, salaId: sala, dataHoraInicio: `${quando}:00` }, base.bancas, banca.id);
  return (
    <>
      <Input label="Nova data e hora" name="quando" type="datetime-local" value={quando} onChange={(e) => setQuando(e.target.value)}
        error={!quando ? 'Informe a data e a hora.' : undefined} />
      {banca.modalidade !== 'REMOTA' && (
        <Select label="Sala" name="sala" value={salaId} onChange={(e) => setSalaId(e.target.value)}
          options={base.salas.map((s) => ({ value: s.id, label: rotuloSala(s) }))} error={conflito ? 'Sala ocupada nesse horário.' : undefined} />
      )}
      <Button disabled={enviando || !quando || Boolean(conflito) || (banca.modalidade !== 'REMOTA' && !sala)} onClick={() => onConfirmar(`${quando}:00`, sala)}>Reagendar</Button>
    </>
  );
}

function exportarCsv(linhas: string[][]) {
  const celula = (texto: string) => `"${(/^[=+\-@]/.test(texto) ? `'${texto}` : texto).replaceAll('"', '""')}"`;
  const csv = linhas.map((l) => l.map(celula).join(';')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'agenda-bancas.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

/** RF12 */
export default function AgendaBancas() {
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [reagendando, setReagendando] = useState<BancaComMembros | null>(null);
  const [detalhe, setDetalhe] = useState<BancaComMembros | null>(null);
  const { mensagem, enviando, executar } = useAcao();
  const { dados, erro, recarregar } = useCarregar(async () => ({ base: await carregarBase(), periodo: await periodoService.atual() }));

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, periodo }) => {
        const tccDe = (b: BancaComMembros) => base.tccs.find((t) => t.id === b.tccId);
        const aluno = (b: BancaComMembros) => base.nomeAluno(tccDe(b)?.alunoId);
        const titulo = (b: BancaComMembros) => tccDe(b)?.titulo ?? '—';
        const sala = (b: BancaComMembros) => {
          const s = base.salas.find((x) => x.id === b.salaId);
          return s ? `${s.bloco}-${s.nome.replace(/\D/g, '') || s.nome}` : 'Remota';
        };
        const aceitos = (b: BancaComMembros) => {
          const titulares = b.membrosBanca.filter(ehTitular);
          return titulares.length ? `${titulares.filter((m) => m.statusConvite === 'ACEITO').length}/${titulares.length} aceitos` : '—';
        };
        // Conflito: pedido em aberto que choca com outra banca já confirmada ou pedida antes.
        const emConflito = (b: BancaComMembros) =>
          (b.status === 'SOLICITADA' || b.status === 'REAGENDADA') &&
          Boolean(conflitoDeSala(b, base.bancas.filter((o) => o.status === 'CONFIRMADA' || o.id < b.id), b.id));
        const filtradas = base.bancas
          .filter((b) => (!status || b.status === status) && `${aluno(b)} ${titulo(b)}`.toLowerCase().includes(busca.toLowerCase()))
          .sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio));
        const total = (s: StatusBanca) => base.bancas.filter((b) => b.status === s).length;

        async function agir(acao: () => Promise<void>, sucesso: string) {
          await executar(async () => { await acao(); await recarregar(); }, sucesso);
        }

        return (
          <>
            <PageHeader title={`Agenda de bancas — ${periodo?.descricao ?? ''}`}>
              <input className="form-control w-auto" placeholder="Buscar aluno ou título" aria-label="Buscar aluno ou título"
                value={busca} onChange={(e) => setBusca(e.target.value)} />
              <Select name="status" className="" value={status} onChange={(e) => setStatus(e.target.value)}
                placeholder="Todos os status" options={STATUS.map((s) => ({ value: s, label: s }))} />
              <Button variant="outline-secondary" onClick={() => exportarCsv([
                ['Data/hora', 'Aluno', 'Título', 'Sala', 'Membros', 'Status'],
                ...filtradas.map((b) => [dataHora(b.dataHoraInicio), aluno(b), titulo(b), sala(b), aceitos(b), b.status]),
              ])}>Exportar CSV</Button>
            </PageHeader>
            {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
            <div className="row g-3 mb-3">
              <Indicador rotulo="Solicitadas" valor={total('SOLICITADA')} cor="warning" />
              <Indicador rotulo="Confirmadas" valor={total('CONFIRMADA')} cor="primary" />
              <Indicador rotulo="Realizadas" valor={total('REALIZADA')} cor="success" />
              <Indicador rotulo="Conflitos" valor={base.bancas.filter(emConflito).length} cor="danger" />
            </div>
            <Card>
              <Table
                data={filtradas}
                rowClassName={(b) => (emConflito(b) ? 'table-danger' : '')}
                columns={[
                  { header: 'Data / hora', render: (b) => <span className="text-nowrap">{diaMes(b.dataHoraInicio)} {hora(b.dataHoraInicio)}</span> },
                  { header: 'Aluno', render: aluno },
                  { header: 'Título', render: titulo },
                  { header: 'Sala', render: sala },
                  { header: 'Membros', render: aceitos },
                  { header: 'Status', render: (b) => <Badge>{b.status}</Badge> },
                ]}
                renderActions={(b) => (
                  <>
                    {emConflito(b) && <span className="text-danger small text-nowrap align-self-center"><i className="bi bi-exclamation-triangle me-1" />Sala ocupada</span>}
                    {(b.status === 'SOLICITADA' || b.status === 'REAGENDADA') && !emConflito(b) &&
                      <Button size="sm" variant="success" disabled={enviando} onClick={() => void agir(() => confirmarBanca(b), 'Banca confirmada.')}>Confirmar</Button>}
                    {ABERTAS.includes(b.status) && (
                      <>
                        <Button size="sm" variant="outline-secondary" onClick={() => setReagendando(b)}>Reagendar</Button>
                        <Button size="sm" variant="outline-danger" disabled={enviando}
                          onClick={() => window.confirm(`Cancelar a banca de ${aluno(b)}?`) && void agir(() => cancelarBanca(b), 'Banca cancelada.')}>Cancelar</Button>
                      </>
                    )}
                    <Button size="sm" variant="outline-primary" onClick={() => setDetalhe(b)}>Detalhes</Button>
                    {b.status === 'REALIZADA' && <Link className="btn btn-sm btn-outline-secondary" to={`/bancas/${b.id}/ata`}>Ata</Link>}
                  </>
                )}
              />
            </Card>
            <Modal show={reagendando !== null} title="Reagendar banca" onClose={() => setReagendando(null)}>
              {reagendando && (
                <Reagendar base={base} banca={reagendando} enviando={enviando} onConfirmar={(quando, salaId) => {
                  const banca = reagendando;
                  setReagendando(null);
                  void agir(() => reagendarBanca(banca, quando, salaId), 'Banca reagendada. Confirme o novo horário.');
                }} />
              )}
            </Modal>
            <Modal show={detalhe !== null} title="Detalhes da banca" onClose={() => setDetalhe(null)}>
              {detalhe && (
                <>
                  <p><strong>{aluno(detalhe)}</strong><br />{titulo(detalhe)}</p>
                  <p>{dataHora(detalhe.dataHoraInicio)} · {detalhe.duracaoMinutos} min · {detalhe.modalidade} · {sala(detalhe)}</p>
                  {detalhe.linkRemoto && <p className="text-break">{detalhe.linkRemoto}</p>}
                  <ul>
                    {detalhe.membrosBanca.map((m) => (
                      <li key={m.id}>{base.nomeProfessor(m.professorId)} <Badge>{m.papel}</Badge> <Badge>{m.statusConvite}</Badge></li>
                    ))}
                  </ul>
                </>
              )}
            </Modal>
          </>
        );
      }}
    </Carregando>
  );
}
