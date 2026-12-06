import { Link } from 'react-router-dom';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Indicador from '../components/Indicador';
import PageHeader from '../components/PageHeader';
import { useCarregar } from '../hooks/useCarregar';
import { bancaService } from '../services/bancaService';
import { pedidosPendentes } from '../services/usuarioService';

export default function PainelCoordenador() {
  const { dados, erro } = useCarregar(async () => ({
    bancas: await bancaService.listar(),
    pedidos: await pedidosPendentes(),
  }));
  return (
    <Carregando dados={dados} erro={erro}>
      {({ bancas, pedidos }) => {
        const total = (status: string) => bancas.filter((b) => b.status === status).length;
        return (
          <>
            <PageHeader title="Início" subtitle="Visão geral das bancas." />
            <div className="row g-3 mb-3">
              <Indicador rotulo="Solicitadas" valor={total('SOLICITADA')} cor="warning" />
              <Indicador rotulo="Confirmadas" valor={total('CONFIRMADA')} cor="primary" />
              <Indicador rotulo="Realizadas" valor={total('REALIZADA')} cor="success" />
            </div>
            <Card title="Próximas ações">
              <Link to="/usuarios" className="d-block">{pedidos.length} cadastro(s) aguardando aprovação</Link>
              <Link to="/agenda">{total('SOLICITADA') + total('REAGENDADA')} banca(s) aguardando confirmação</Link>
            </Card>
          </>
        );
      }}
    </Carregando>
  );
}
