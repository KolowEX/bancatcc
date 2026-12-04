import { useState } from 'react';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import FileInput from '../components/FileInput';
import HistoricoArquivos from '../components/HistoricoArquivos';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import TextArea from '../components/TextArea';
import CadastroTcc from './CadastroTcc';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { arquivoService } from '../services/arquivoService';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import { proximaVersao, validarPdf } from '../models/ArquivoTcc';
import type { ArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import type { StatusTcc, Tcc } from '../models/Tcc';
import { agoraIso, megabytes } from '../models/formatos';

// O JSON Server limita o corpo da requisição a 10 MB; Base64 aumenta o arquivo em ~33%.
const LIMITE_BASE64 = 5 * 1024 * 1024;

const TIPOS: Record<StatusTcc, TipoArquivo[]> = {
  EM_ANDAMENTO: ['PRE_BANCA'], APTO_BANCA: ['PRE_BANCA'], REPROVADO: ['PRE_BANCA'], AGENDADO: [],
  APROVADO: ['VERSAO_FINAL'], APROVADO_COM_RESSALVAS: ['VERSAO_CORRIGIDA', 'VERSAO_FINAL'], CONCLUIDO: [],
};

const ROTULOS: Record<TipoArquivo, string> = {
  PRE_BANCA: 'PRE_BANCA — versão para a banca',
  VERSAO_CORRIGIDA: 'VERSAO_CORRIGIDA — após correções',
  VERSAO_FINAL: 'VERSAO_FINAL — versão definitiva',
};

interface Selecionado {
  arquivo: File;
  conteudo: string; // data URL
  hash: string;
}

function lerArquivo(arquivo: File, aoProgredir: (p: number) => void): Promise<Selecionado> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onprogress = (e) => e.lengthComputable && aoProgredir(Math.round((e.loaded / e.total) * 100));
    leitor.onerror = () => rejeitar(new Error('Não foi possível ler o arquivo.'));
    leitor.onload = async () => {
      const resumo = await crypto.subtle.digest('SHA-256', await arquivo.arrayBuffer());
      const hash = [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, '0')).join('');
      aoProgredir(100);
      resolver({ arquivo, conteudo: String(leitor.result), hash });
    };
    leitor.readAsDataURL(arquivo);
  });
}

interface FormularioProps {
  tcc: Tcc;
  arquivos: ArquivoTcc[];
  orientadorUsuarioId?: number;
  onEnviado: () => Promise<void>;
}

function Formulario({ tcc, arquivos, orientadorUsuarioId, onEnviado }: FormularioProps) {
  const { usuario } = useAuth();
  const tipos = TIPOS[tcc.status];
  const [tipo, setTipo] = useState<TipoArquivo>(tipos[0]);
  const [selecionado, setSelecionado] = useState<Selecionado | null>(null);
  const [nome, setNome] = useState('');
  const [progresso, setProgresso] = useState(0);
  const [erro, setErro] = useState('');
  const [observacao, setObservacao] = useState('');
  const { mensagem, enviando, executar } = useAcao();

  async function escolher(arquivo: File) {
    const problema = validarPdf(arquivo);
    setErro(problema ?? '');
    setSelecionado(null);
    setNome(problema ? '' : arquivo.name);
    if (!problema) setSelecionado(await lerArquivo(arquivo, setProgresso));
  }

  async function enviar() {
    if (!selecionado) {
      setErro('Selecione um arquivo PDF.');
      return;
    }
    const { arquivo, conteudo, hash } = selecionado;
    const versao = proximaVersao(arquivos);
    const ok = await executar(async () => {
      await arquivoService.criar({
        tccId: tcc.id, enviadoPor: usuario!.id, tipo, versao,
        nomeOriginal: arquivo.name, caminhoStorage: `tccs/${tcc.id}/v${versao}.pdf`,
        mimeType: 'application/pdf', tamanhoBytes: arquivo.size, hashSha256: hash,
        enviadoEm: agoraIso(), status: 'PENDENTE', observacao: observacao.trim() || undefined,
        conteudoBase64: arquivo.size <= LIMITE_BASE64 ? conteudo : undefined,
      });
      if (orientadorUsuarioId) {
        await notificacaoService.enviar(orientadorUsuarioId, 'ENVIO_ARQUIVO', `${usuario!.nome} enviou a v${versao} do PDF.`);
      }
      await onEnviado();
    }, `Versão ${versao} enviada. Aguarde a análise do orientador.`);
    if (ok) {
      setSelecionado(null);
      setNome('');
      setObservacao('');
    }
  }

  return (
    <Card>
      {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
      <Select label="Tipo de envio" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoArquivo)}
        options={tipos.map((t) => ({ value: t, label: ROTULOS[t] }))} />
      <FileInput label="Arraste o PDF aqui" hint="ou clique para selecionar · somente .pdf · máx. 20 MB"
        accept="application/pdf" onChange={(a) => void escolher(a)} error={erro} />
      {nome && (
        <div className="border rounded p-2 mb-3 d-flex align-items-center gap-3">
          <i className="bi bi-file-earmark-pdf-fill text-danger fs-3" />
          <div className="flex-grow-1">
            <div className="small fw-bold">{nome} {selecionado && `· ${megabytes(selecionado.arquivo.size)}`}</div>
            <div className="progress" style={{ height: 6 }}><div className="progress-bar" style={{ width: `${progresso}%` }} /></div>
          </div>
          <small>{progresso}%</small>
        </div>
      )}
      <TextArea label="Observação para o orientador" name="observacao" rows={2} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
      <Button className="w-100" disabled={enviando} onClick={() => void enviar()}>{enviando ? 'Enviando…' : 'Enviar arquivo'}</Button>
    </Card>
  );
}

export default function EnvioPdf() {
  const { usuario } = useAuth();
  const { dados, erro, recarregar } = useCarregar(async () => {
    const base = await carregarBase();
    const aluno = base.alunos.find((a) => a.usuarioId === usuario!.id);
    const tcc = base.tccs.find((t) => t.alunoId === aluno?.id);
    const arquivos = tcc ? await arquivoService.listar(`?tccId=${tcc.id}`) : [];
    return { base, aluno, tcc, arquivos, periodo: await periodoService.atual() };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, aluno, tcc, arquivos, periodo }) => {
        if (!aluno || !periodo) return <Alert variant="warning">Cadastro de aluno ou período letivo não encontrado.</Alert>;
        if (!tcc) return <CadastroTcc base={base} alunoId={aluno.id} periodoId={periodo.id} onSalvo={recarregar} />;
        const aprovado = arquivos.filter((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR')
          .sort((a, b) => b.versao - a.versao)[0];
        return (
          <>
            <PageHeader title="Envio do arquivo do TCC" subtitle={tcc.titulo} />
            <div className="row g-3 align-items-start">
              <div className="col-xl-5">
                {TIPOS[tcc.status].length > 0
                  ? <Formulario key={tcc.status} tcc={tcc} arquivos={arquivos} onEnviado={recarregar}
                      orientadorUsuarioId={base.usuarioDoProfessor(tcc.orientadorId)} />
                  : <Alert variant="info">Não há envios disponíveis com o TCC em {tcc.status}.</Alert>}
              </div>
              <div className="col-xl-7">
                <Card title="Histórico de versões">
                  <HistoricoArquivos arquivos={arquivos} />
                  {aprovado && (
                    <div className="border rounded bg-light p-2 mt-3 small text-break">
                      <i className="bi bi-shield-check me-2" />
                      Hash SHA-256 da v{aprovado.versao}: {aprovado.hashSha256.slice(0, 4)}…{aprovado.hashSha256.slice(-4)} — este é o arquivo avaliado pela banca.
                    </div>
                  )}
                </Card>
              </div>
            </div>
          </>
        );
      }}
    </Carregando>
  );
}
