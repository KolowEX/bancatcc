import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import PageHeader from '../components/PageHeader';
import Select from '../components/Select';
import TextArea from '../components/TextArea';
import { useAcao } from '../hooks/useAcao';
import { tccService } from '../services/tccService';
import type { Base } from '../services/dadosService';
import { agoraIso } from '../models/formatos';

interface CadastroTccProps {
  base: Base;
  alunoId: number;
  periodoId: number;
  onSalvo: () => Promise<void>;
}

/** RF05 */
export default function CadastroTcc({ base, alunoId, periodoId, onSalvo }: CadastroTccProps) {
  const [form, setForm] = useState({ titulo: '', resumo: '', palavrasChave: '', orientadorId: '', coorientadorId: '' });
  const [validar, setValidar] = useState(false);
  const { mensagem, enviando, executar } = useAcao();
  const professores = base.professores.filter((p) => !p.externo).map((p) => ({ value: p.id, label: base.nomeProfessor(p.id) }));

  const alterar = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });
  const obrigatorio = (valor: string) => (validar && !valor.trim() ? 'Campo obrigatório.' : undefined);
  const mesmoProfessor = form.coorientadorId !== '' && form.coorientadorId === form.orientadorId;

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setValidar(true);
    const campos = [form.titulo, form.resumo, form.palavrasChave, form.orientadorId];
    if (campos.some((c) => !c.trim()) || mesmoProfessor) return;
    await executar(async () => {
      await tccService.criar({
        alunoId, periodoId,
        titulo: form.titulo.trim(), resumo: form.resumo.trim(), palavrasChave: form.palavrasChave.trim(),
        orientadorId: Number(form.orientadorId),
        coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
        status: 'EM_ANDAMENTO', criadoEm: agoraIso(),
      });
      await onSalvo();
    }, 'TCC cadastrado.');
  }

  return (
    <>
      <PageHeader title="Cadastrar TCC" subtitle="Depois do cadastro, você poderá enviar o PDF." />
      {mensagem && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
      <Card>
        <form onSubmit={salvar} noValidate>
          <Input label="Título" name="titulo" value={form.titulo} onChange={alterar} error={obrigatorio(form.titulo)} />
          <TextArea label="Resumo" name="resumo" rows={4} value={form.resumo} onChange={alterar} error={obrigatorio(form.resumo)} />
          <Input label="Palavras-chave" name="palavrasChave" value={form.palavrasChave} onChange={alterar} error={obrigatorio(form.palavrasChave)} />
          <Select label="Orientador" name="orientadorId" value={form.orientadorId} onChange={alterar} options={professores}
            placeholder="Selecione…" error={obrigatorio(form.orientadorId)} />
          <Select label="Coorientador (opcional)" name="coorientadorId" value={form.coorientadorId} onChange={alterar} options={professores}
            placeholder="Nenhum" error={mesmoProfessor ? 'Deve ser diferente do orientador.' : undefined} />
          <Button type="submit" disabled={enviando}>Cadastrar</Button>
        </form>
      </Card>
    </>
  );
}
