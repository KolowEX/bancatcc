import Carregando from '../components/Carregando';
import Crud from '../components/Crud';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { salaService } from '../services/salaService';
import { bancaService } from '../services/bancaService';
import type { NovaSala, Sala } from '../models/Sala';

/** RF02 */
export default function Salas() {
  const { dados, erro, recarregar } = useCarregar(() => salaService.listar());
  const { mensagem, enviando, executar } = useAcao();

  return (
    <Carregando dados={dados} erro={erro}>
      {(salas) => (
        <Crud<Sala>
          titulo="Salas" itens={salas} mensagem={mensagem} enviando={enviando}
          campos={[
            { name: 'nome', label: 'Nome' }, { name: 'bloco', label: 'Bloco' },
            { name: 'capacidade', label: 'Capacidade', type: 'number' },
            { name: 'possuiProjetor', label: 'Possui projetor', type: 'checkbox' },
          ]}
          colunas={[
            { header: 'Nome', render: (s) => s.nome }, { header: 'Bloco', render: (s) => s.bloco },
            { header: 'Capacidade', render: (s) => s.capacidade }, { header: 'Projetor', render: (s) => (s.possuiProjetor ? 'Sim' : 'Não') },
          ]}
          paraValores={(s) => ({ nome: s?.nome ?? '', bloco: s?.bloco ?? '', capacidade: String(s?.capacidade ?? ''), possuiProjetor: s?.possuiProjetor ?? false })}
          validar={(v): Record<string, string> => (Number.isInteger(Number(v.capacidade)) && Number(v.capacidade) > 0 ? {} : { capacidade: 'Informe um inteiro positivo.' })}
          onSalvar={(v, sala) => executar(async () => {
            const dadosSala: NovaSala = { nome: String(v.nome).trim(), bloco: String(v.bloco).trim(), capacidade: Number(v.capacidade), possuiProjetor: Boolean(v.possuiProjetor) };
            await (sala ? salaService.atualizar(sala.id, dadosSala) : salaService.criar(dadosSala));
            await recarregar();
          }, 'Sala salva.')}
          onExcluir={(sala) => void executar(async () => {
            // O JSON Server apagaria em cascata as bancas ligadas à sala.
            if ((await bancaService.listar()).some((b) => b.salaId === sala.id)) throw new Error('A sala tem bancas vinculadas e não pode ser excluída.');
            await salaService.excluir(sala.id);
            await recarregar();
          }, 'Sala excluída.')}
        />
      )}
    </Carregando>
  );
}
