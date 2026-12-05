import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import PageHeader from '../components/PageHeader';
import Table from '../components/Table';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { responderConvite } from '../services/fluxoService';
import type { BancaComMembros } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import { dataHora } from '../models/formatos';

export default function MinhasBancas() {
  const { usuario } = useAuth();
  const { mensagem, enviando, executar } = useAcao();
  const { dados, erro, recarregar } = useCarregar(async () => {
    const base = await carregarBase();
    const professor = base.professores.find((p) => p.usuarioId === usuario!.id);
    const linhas = base.bancas.flatMap((banca) =>
      banca.membrosBanca.filter((m) => m.professorId === professor?.id).map((membro) => ({ id: banca.id, banca, membro })));
    return { base, linhas };
  });

  const responder = (banca: BancaComMembros, membro: MembroBanca, aceitar: boolean) =>
    void executar(async () => {
      await responderConvite(banca, membro, aceitar);
      await recarregar();
    }, aceitar ? 'Convite aceito.' : 'Convite recusado.');

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, linhas }) => (
        <>
          <PageHeader title="Minhas bancas" />
          {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
          <Card>
            <Table
              data={linhas}
              columns={[
                { header: 'Data / hora', render: (l) => dataHora(l.banca.dataHoraInicio) },
                { header: 'Aluno', render: (l) => base.nomeAluno(base.tccs.find((t) => t.id === l.banca.tccId)?.alunoId) },
                { header: 'Papel', render: (l) => <Badge>{l.membro.papel}</Badge> },
                { header: 'Convite', render: (l) => <Badge>{l.membro.statusConvite}</Badge> },
                { header: 'Status', render: (l) => <Badge>{l.banca.status}</Badge> },
              ]}
              renderActions={({ banca, membro }) => (
                <>
                  {membro.statusConvite === 'PENDENTE' && (banca.status === 'SOLICITADA' || banca.status === 'REAGENDADA') && (
                    <>
                      <Button size="sm" variant="success" disabled={enviando} onClick={() => responder(banca, membro, true)}>Aceitar</Button>
                      <Button size="sm" variant="outline-danger" disabled={enviando} onClick={() => responder(banca, membro, false)}>Recusar</Button>
                    </>
                  )}
                  {membro.statusConvite === 'ACEITO' && membro.papel !== 'SUPLENTE' && banca.status !== 'CANCELADA' &&
                    <Link className="btn btn-sm btn-outline-primary" to={`/minhas-bancas/${banca.id}`}>Avaliar</Link>}
                  {banca.status === 'REALIZADA' && <Link className="btn btn-sm btn-outline-secondary" to={`/bancas/${banca.id}/ata`}>Ata</Link>}
                </>
              )}
            />
          </Card>
        </>
      )}
    </Carregando>
  );
}
