import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import HistoricoArquivos from '../components/HistoricoArquivos';
import PageHeader from '../components/PageHeader';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { arquivoService } from '../services/arquivoService';
import { decidirArquivo } from '../services/fluxoService';

export default function Orientandos() {
  const { usuario } = useAuth();
  const { mensagem, enviando, executar } = useAcao();
  const { dados, erro, recarregar } = useCarregar(async () => {
    const [base, arquivos] = await Promise.all([carregarBase(), arquivoService.listar()]);
    const professor = base.professores.find((p) => p.usuarioId === usuario!.id);
    return { base, arquivos, tccs: base.tccs.filter((t) => t.orientadorId === professor?.id) };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, arquivos, tccs }) => (
        <>
          <PageHeader title="Orientandos" subtitle="Aprove ou rejeite as versões enviadas." />
          {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
          {tccs.length === 0 && <Alert variant="info">Você não orienta nenhum TCC.</Alert>}
          {tccs.map((tcc) => (
            <Card key={tcc.id} className="mb-3">
              <div className="d-flex justify-content-between gap-2 mb-2">
                <div>
                  <h2 className="h6 fw-bold mb-0">{base.nomeAluno(tcc.alunoId)}</h2>
                  <div className="small text-secondary">{tcc.titulo}</div>
                </div>
                <div><Badge>{tcc.status}</Badge></div>
              </div>
              <HistoricoArquivos
                arquivos={arquivos.filter((a) => a.tccId === tcc.id)}
                renderActions={(a) => a.status === 'PENDENTE' && (
                  <>
                    {[true, false].map((aprovar) => (
                      <Button key={String(aprovar)} size="sm" variant={aprovar ? 'success' : 'outline-danger'} disabled={enviando}
                        onClick={() => void executar(async () => { await decidirArquivo(a, aprovar); await recarregar(); },
                          `Versão ${a.versao} ${aprovar ? 'aprovada' : 'rejeitada'}.`)}>
                        {aprovar ? 'Aprovar' : 'Rejeitar'}
                      </Button>
                    ))}
                  </>
                )}
              />
            </Card>
          ))}
        </>
      )}
    </Carregando>
  );
}
