import { useParams } from 'react-router-dom';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import PageHeader from '../components/PageHeader';
import { useCarregar } from '../hooks/useCarregar';
import { carregarBase } from '../services/dadosService';
import { avaliacaoService } from '../services/bancaService';
import { rotuloSala } from '../models/Sala';
import { data, hora, nota } from '../models/formatos';

/** RF16 */
export default function Ata() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { dados, erro } = useCarregar(async () => ({ base: await carregarBase(), avaliacoes: await avaliacaoService.listar() }));

  return (
    <Carregando dados={dados} erro={erro}>
      {({ base, avaliacoes }) => {
        const banca = base.bancas.find((b) => b.id === Number(id));
        const tcc = base.tccs.find((t) => t.id === banca?.tccId);
        const participa = usuario!.perfil === 'COORDENADOR' || base.usuarioDoAluno(tcc?.alunoId) === usuario!.id ||
          banca?.membrosBanca.some((m) => base.usuarioDoProfessor(m.professorId) === usuario!.id);
        if (!banca || !tcc || !participa) return <Alert variant="warning">Ata não encontrada.</Alert>;
        if (banca.status !== 'REALIZADA') return <Alert variant="info">A ata é gerada depois que a banca é realizada.</Alert>;
        const sala = base.salas.find((s) => s.id === banca.salaId);
        return (
          <>
            <PageHeader title="Ata de defesa de TCC">
              <Button className="nao-imprimir" onClick={() => window.print()}>Imprimir</Button>
            </PageHeader>
            <Card>
              <p>
                Em {data(banca.dataHoraInicio)}, às {hora(banca.dataHoraInicio)}, em {sala ? rotuloSala(sala) : 'ambiente remoto'},
                {' '}{base.nomeAluno(tcc.alunoId)} defendeu o trabalho <strong>“{tcc.titulo}”</strong>.
              </p>
              <table className="table">
                <thead><tr><th>Membro</th><th>Papel</th><th>Nota</th><th>Parecer</th></tr></thead>
                <tbody>
                  {banca.membrosBanca.map((m) => {
                    const avaliacao = avaliacoes.find((a) => a.membroBancaId === m.id);
                    return (
                      <tr key={m.id}>
                        <td>{base.nomeProfessor(m.professorId)}</td><td>{m.papel}</td>
                        <td>{avaliacao ? nota(avaliacao.nota) : '—'}</td><td>{avaliacao?.parecer ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p><strong>Nota final:</strong> {nota(banca.notaFinal ?? 0)} · <strong>Resultado:</strong> {banca.resultado}</p>
              {banca.prazoCorrecoes && <p>Prazo para correções: {data(banca.prazoCorrecoes)}</p>}
              {banca.membrosBanca.filter((m) => m.papel !== 'SUPLENTE').map((m) => (
                <div key={m.id} className="mt-5 text-center">______________________________<br />{base.nomeProfessor(m.professorId)}</div>
              ))}
            </Card>
          </>
        );
      }}
    </Carregando>
  );
}
