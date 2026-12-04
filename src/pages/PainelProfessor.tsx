import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Indicador from '../components/Indicador';
import PageHeader from '../components/PageHeader';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { arquivoService } from '../services/arquivoService';
import { dataHora } from '../models/formatos';

export default function PainelProfessor() {
  const { usuario } = useAuth();
  const { dados, erro } = useCarregar(async () => {
    const [base, pendentes] = await Promise.all([carregarBase(), arquivoService.listar('?status=PENDENTE')]);
    const professor = base.professores.find((p) => p.usuarioId === usuario!.id);
    const bancas = base.bancas.filter((b) => b.membrosBanca.some((m) => m.professorId === professor?.id));
    const convites = bancas.filter((b) => b.status !== 'CANCELADA' && b.status !== 'REALIZADA' &&
      b.membrosBanca.some((m) => m.professorId === professor?.id && m.statusConvite === 'PENDENTE'));
    const meus = new Set(base.tccs.filter((t) => t.orientadorId === professor?.id).map((t) => t.id));
    return { base, bancas, convites, pdfs: pendentes.filter((a) => meus.has(a.tccId)) };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, bancas, convites, pdfs }) => (
        <>
          <PageHeader title="Início" subtitle="Suas próximas ações." />
          <div className="row g-3 mb-3">
            <Indicador rotulo="Solicitadas" valor={bancas.filter((b) => b.status === 'SOLICITADA').length} cor="warning" />
            <Indicador rotulo="Confirmadas" valor={bancas.filter((b) => b.status === 'CONFIRMADA').length} cor="primary" />
            <Indicador rotulo="Realizadas" valor={bancas.filter((b) => b.status === 'REALIZADA').length} cor="success" />
          </div>
          <Card title="Pendências">
            <ul className="mb-0">
              <li><Link to="/orientandos">{pdfs.length} PDF(s) aguardando sua análise</Link></li>
              <li><Link to="/minhas-bancas">{convites.length} convite(s) de banca sem resposta</Link></li>
              {bancas.filter((b) => b.status === 'CONFIRMADA').map((b) => (
                <li key={b.id}><Link to="/minhas-bancas">Banca de {base.nomeAluno(base.tccs.find((t) => t.id === b.tccId)?.alunoId)} em {dataHora(b.dataHoraInicio)}</Link></li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </Carregando>
  );
}
