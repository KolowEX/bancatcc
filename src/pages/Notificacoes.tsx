import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import PageHeader from '../components/PageHeader';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { notificacaoService } from '../services/notificacaoService';
import { dataHora } from '../models/formatos';

/** RF17 */
export default function Notificacoes() {
  const { usuario } = useAuth();
  const { mensagem, executar } = useAcao();
  const { dados, erro, recarregar } = useCarregar(() => notificacaoService.doUsuario(usuario!.id));

  async function marcarLida(id: number) {
    await executar(async () => {
      await notificacaoService.atualizar(id, { lida: true });
      await recarregar();
    }, 'Notificação marcada como lida.');
  }

  return (
    <Carregando dados={dados} erro={erro}>
      {(avisos) => (
        <>
          <PageHeader title="Notificações" subtitle={`${avisos.filter((n) => !n.lida).length} não lida(s)`} />
          {mensagem?.tipo === 'danger' && <Alert variant="danger">{mensagem.texto}</Alert>}
          <Card>
            {avisos.length === 0 && <p className="text-secondary mb-0">Nenhuma notificação.</p>}
            <ul className="list-group list-group-flush">
              {avisos.map((n) => (
                <li key={n.id} className="list-group-item d-flex flex-wrap gap-2 align-items-center px-0">
                  <Badge variant={n.lida ? 'secondary' : 'primary'}>{n.tipo}</Badge>
                  <span className={`flex-grow-1 ${n.lida ? '' : 'fw-bold'}`}>{n.mensagem}</span>
                  <small className="text-secondary">{dataHora(n.enviadaEm)}</small>
                  {!n.lida && <Button size="sm" variant="outline-secondary" onClick={() => void marcarLida(n.id)}>Marcar como lida</Button>}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </Carregando>
  );
}
