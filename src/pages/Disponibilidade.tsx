import { useState } from 'react';
import type { FormEvent } from 'react';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import Table from '../components/Table';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { disponibilidadeService, professorService } from '../services/professorService';
import { data, hora } from '../models/formatos';

/** RF15 */
export default function Disponibilidade() {
  const { usuario } = useAuth();
  const [form, setForm] = useState({ dia: '', das: '08:00', ate: '12:00' });
  const [erroForm, setErroForm] = useState('');
  const { mensagem, enviando, executar } = useAcao();
  const { dados, erro, recarregar } = useCarregar(async () => {
    const [professor] = await professorService.listar(`?usuarioId=${usuario!.id}`);
    const intervalos = await disponibilidadeService.listar(`?professorId=${professor.id}&_sort=inicio`);
    return { professor, intervalos };
  });

  return (
    <Carregando dados={dados} erro={erro}>
      {({ professor, intervalos }) => {
        async function adicionar(e: FormEvent<HTMLFormElement>) {
          e.preventDefault();
          const inicio = `${form.dia}T${form.das}:00`;
          const fim = `${form.dia}T${form.ate}:00`;
          const problema = !form.dia || !form.das || !form.ate ? 'Preencha o dia e os horários.'
            : fim <= inicio ? 'O fim deve ser depois do início.'
            : intervalos.some((i) => inicio < i.fim && i.inicio < fim) ? 'Já existe um intervalo que se sobrepõe a esse.' : '';
          setErroForm(problema);
          if (problema) return;
          await executar(async () => {
            await disponibilidadeService.criar({ professorId: professor.id, inicio, fim });
            await recarregar();
          }, 'Intervalo adicionado.');
        }
        return (
          <>
            <PageHeader title="Disponibilidade" subtitle="Informe quando você pode participar de bancas." />
            {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
            <Card className="mb-3">
              <form className="row align-items-end" onSubmit={adicionar} noValidate>
                <div className="col-md-4"><Input label="Dia" name="dia" type="date" value={form.dia} onChange={(e) => setForm({ ...form, dia: e.target.value })} error={erroForm} /></div>
                <div className="col-md-3"><Input label="Das" name="das" type="time" value={form.das} onChange={(e) => setForm({ ...form, das: e.target.value })} /></div>
                <div className="col-md-3"><Input label="Até" name="ate" type="time" value={form.ate} onChange={(e) => setForm({ ...form, ate: e.target.value })} /></div>
                <div className="col-md-2 mb-3"><Button type="submit" className="w-100" disabled={enviando}>Adicionar</Button></div>
              </form>
            </Card>
            <Card>
              <Table
                data={intervalos}
                columns={[
                  { header: 'Dia', render: (i) => data(i.inicio) },
                  { header: 'Das', render: (i) => hora(i.inicio) },
                  { header: 'Até', render: (i) => hora(i.fim) },
                ]}
                renderActions={(i) => (
                  <Button size="sm" variant="outline-danger" disabled={enviando}
                    onClick={() => void executar(async () => { await disponibilidadeService.excluir(i.id); await recarregar(); }, 'Intervalo removido.')}>
                    Excluir
                  </Button>
                )}
              />
            </Card>
          </>
        );
      }}
    </Carregando>
  );
}
