import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import PageHeader from '../components/PageHeader';
import Table from '../components/Table';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { pedidosPendentes } from '../services/usuarioService';
import { aprovarCadastro, recusarCadastro } from '../services/cadastroService';

export default function Solicitacoes() {
  const { dados, erro, recarregar } = useCarregar(() => pedidosPendentes());
  const { mensagem, enviando, executar } = useAcao();
  const decidir = (acao: () => Promise<unknown>, sucesso: string) =>
    void executar(async () => { await acao(); await recarregar(); }, sucesso);

  return (
    <Carregando dados={dados} erro={erro}>
      {(pedidos) => (
        <>
          <PageHeader title="Solicitações de cadastro" />
          {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
          <Card>
            <Table
              vazio="Nenhum cadastro aguardando aprovação."
              data={pedidos}
              columns={[
                { header: 'Nome', render: (u) => u.nome },
                { header: 'E-mail', render: (u) => u.email },
                { header: 'Perfil', render: (u) => u.perfil },
                { header: 'Matrícula / SIAPE', render: (u) => u.dadosCadastro?.matricula ?? u.dadosCadastro?.siape ?? '—' },
              ]}
              renderActions={(u) => (
                <>
                  <Button size="sm" variant="success" disabled={enviando}
                    onClick={() => decidir(() => aprovarCadastro(u), `Cadastro de ${u.nome} aprovado.`)}>Aprovar</Button>
                  <Button size="sm" variant="outline-danger" disabled={enviando}
                    onClick={() => window.confirm(`Recusar o cadastro de ${u.nome}?`) && decidir(() => recusarCadastro(u), 'Cadastro recusado.')}>Recusar</Button>
                </>
              )}
            />
          </Card>
        </>
      )}
    </Carregando>
  );
}
