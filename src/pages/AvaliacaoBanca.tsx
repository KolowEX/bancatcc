import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import ArquivoLink from '../components/ArquivoLink';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import TextArea from '../components/TextArea';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { arquivoService } from '../services/arquivoService';
import { avaliacaoService } from '../services/bancaService';
import { registrarAvaliacao } from '../services/fluxoService';
import { CRITERIOS } from '../models/Avaliacao';
import type { Avaliacao } from '../models/Avaliacao';
import type { BancaComMembros } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import { rotuloSala } from '../models/Sala';
import { agoraIso, data, hora, megabytes, nota } from '../models/formatos';

interface Rascunho {
  notas: Record<string, string>;
  parecer: string;
  exigeCorrecoes: boolean;
}

interface FormularioProps {
  banca: BancaComMembros;
  membro: MembroBanca;
  onSalvo: () => Promise<void>;
}

const paraNumero = (texto: string) => Number(texto.replace(',', '.'));

function lerRascunho(chave: string): Rascunho {
  const salvo = localStorage.getItem(chave);
  return salvo ? (JSON.parse(salvo) as Rascunho) : { notas: {}, parecer: '', exigeCorrecoes: false };
}

/** RF13 */
function Formulario({ banca, membro, onSalvo }: FormularioProps) {
  const chave = `bancatcc.rascunho.${membro.id}`;
  const [form, setForm] = useState<Rascunho>(() => lerRascunho(chave));
  const [validar, setValidar] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const { mensagem, enviando, executar } = useAcao();

  const erroNota = (nomeCampo: string, maximo: number) => {
    const texto = form.notas[nomeCampo] ?? '';
    const valor = paraNumero(texto);
    return texto.trim() === '' || Number.isNaN(valor) || valor < 0 || valor > maximo ? `Informe de 0 a ${maximo}.` : undefined;
  };
  const total = CRITERIOS.reduce((soma, c) => soma + (erroNota(c.chave, c.maximo) ? 0 : paraNumero(form.notas[c.chave])), 0);

  async function registrar() {
    setValidar(true);
    if (CRITERIOS.some((c) => erroNota(c.chave, c.maximo)) || !form.parecer.trim()) return;
    await executar(async () => {
      await registrarAvaliacao(banca, {
        membroBancaId: membro.id, nota: Math.round(total * 100) / 100, parecer: form.parecer.trim(),
        exigeCorrecoes: form.exigeCorrecoes, registradaEm: agoraIso(),
      });
      localStorage.removeItem(chave);
      await onSalvo();
    }, 'Avaliação registrada.');
  }

  return (
    <Card title="Critérios">
      {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
      {salvo && <Alert variant="success">Rascunho salvo neste navegador.</Alert>}
      <div className="row">
        {CRITERIOS.map((c) => (
          <div className="col-md-6" key={c.chave}>
            <Input label={`${c.rotulo} (0–${c.maximo})`} name={c.chave} inputMode="decimal" value={form.notas[c.chave] ?? ''}
              onChange={(e) => { setSalvo(false); setForm({ ...form, notas: { ...form.notas, [c.chave]: e.target.value } }); }}
              error={validar ? erroNota(c.chave, c.maximo) : undefined} />
          </div>
        ))}
      </div>
      <div className="bg-light rounded p-3 mb-3 d-flex justify-content-between align-items-center">
        <strong>Nota atribuída</strong><span className="fs-4 fw-bold text-primary">{nota(total)}</span>
      </div>
      <TextArea label="Parecer" name="parecer" rows={4} value={form.parecer}
        onChange={(e) => { setSalvo(false); setForm({ ...form, parecer: e.target.value }); }}
        error={validar && !form.parecer.trim() ? 'Escreva o parecer.' : undefined} />
      <Checkbox label="Exigir correções antes da versão final" name="exigeCorrecoes" checked={form.exigeCorrecoes}
        onChange={(e) => { setSalvo(false); setForm({ ...form, exigeCorrecoes: e.target.checked }); }} />
      <div className="d-flex gap-2">
        <Button variant="outline-secondary" className="flex-fill" onClick={() => { localStorage.setItem(chave, JSON.stringify(form)); setSalvo(true); }}>
          Salvar rascunho
        </Button>
        <Button className="flex-fill" disabled={enviando} onClick={() => void registrar()}>Registrar avaliação</Button>
      </div>
    </Card>
  );
}

function Registrada({ avaliacao }: { avaliacao: Avaliacao }) {
  return (
    <Card title="Sua avaliação">
      <Alert variant="success">Avaliação registrada: nota <strong>{nota(avaliacao.nota)}</strong>.</Alert>
      <p>{avaliacao.parecer}</p>
      {avaliacao.exigeCorrecoes && <Badge variant="warning">Exige correções</Badge>}
    </Card>
  );
}

export default function AvaliacaoBanca() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { dados, erro, recarregar } = useCarregar(async () => {
    const [base, avaliacoes] = await Promise.all([carregarBase(), avaliacaoService.listar()]);
    const banca = base.bancas.find((b) => b.id === Number(id));
    const professor = base.professores.find((p) => p.usuarioId === usuario!.id);
    const membro = banca?.membrosBanca.find((m) => m.professorId === professor?.id);
    const arquivo = banca ? await arquivoService.buscarPorId(banca.arquivoAvaliadoId) : undefined;
    return { base, banca, membro, arquivo, avaliacao: avaliacoes.find((a) => a.membroBancaId === membro?.id) };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, banca, membro, arquivo, avaliacao }) => {
        if (!banca || !membro || membro.papel === 'SUPLENTE') return <Alert variant="warning">Você não é avaliador desta banca.</Alert>;
        const tcc = base.tccs.find((t) => t.id === banca.tccId);
        const sala = base.salas.find((s) => s.id === banca.salaId);
        return (
          <>
            <PageHeader title="Avaliação da banca"
              subtitle={<>{data(banca.dataHoraInicio)} · {hora(banca.dataHoraInicio)} · {sala ? rotuloSala(sala) : 'Remota'} · Papel: <Badge>{membro.papel}</Badge></>} />
            <div className="row g-3 align-items-start">
              <div className="col-xl-5">
                <Card>
                  <div className="small text-secondary">Aluno</div>
                  <p className="fw-bold">{base.nomeAluno(tcc?.alunoId)}</p>
                  <div className="small text-secondary">Título</div>
                  <p className="fw-bold">{tcc?.titulo}</p>
                  {banca.linkRemoto && <p><a href={banca.linkRemoto} target="_blank" rel="noreferrer">Entrar na chamada</a></p>}
                  {arquivo && (
                    <div className="border rounded p-3 d-flex align-items-center gap-3 mb-3">
                      <i className="bi bi-file-earmark-pdf-fill text-danger fs-2" />
                      <div className="flex-grow-1">
                        <div className="fw-bold small">{arquivo.nomeOriginal}</div>
                        <div className="small text-secondary">{arquivo.tipo} · {megabytes(arquivo.tamanhoBytes)}</div>
                      </div>
                      <ArquivoLink nome={arquivo.nomeOriginal} conteudo={arquivo.conteudoBase64}>Abrir</ArquivoLink>
                    </div>
                  )}
                  <div className="small text-secondary">Composição</div>
                  <ul>{banca.membrosBanca.map((m) => <li key={m.id}>{base.nomeProfessor(m.professorId)} — {m.papel.toLowerCase()}</li>)}</ul>
                </Card>
              </div>
              <div className="col-xl-7">
                {avaliacao ? <Registrada avaliacao={avaliacao} />
                  : banca.status === 'CONFIRMADA' ? <Formulario banca={banca} membro={membro} onSalvo={recarregar} />
                  : <Alert variant="info">A avaliação fica disponível quando a banca estiver CONFIRMADA (status atual: {banca.status}).</Alert>}
              </div>
            </div>
          </>
        );
      }}
    </Carregando>
  );
}
