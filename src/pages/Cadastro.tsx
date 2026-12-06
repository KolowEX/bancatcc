import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import Select from '../components/Select';
import { useAcao } from '../hooks/useAcao';
import { useCarregar } from '../hooks/useCarregar';
import { cursoService } from '../services/cursoService';
import { pedirCadastro } from '../services/cadastroService';
import type { Titulacao } from '../models/Professor';
import { agoraIso } from '../models/formatos';

const VAZIO = { nome: '', email: '', senha: '', matricula: '', cursoId: '', siape: '', titulacao: '', areaAtuacao: '', instituicaoOrigem: '' };
type Campo = keyof typeof VAZIO;

export default function Cadastro({ onVoltar }: { onVoltar: () => void }) {
  const [perfil, setPerfil] = useState<'ALUNO' | 'PROFESSOR'>('ALUNO');
  const [form, setForm] = useState(VAZIO);
  const [externo, setExterno] = useState(false);
  const [validar, setValidar] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const { dados: cursos, erro } = useCarregar(() => cursoService.listar());
  const { mensagem, enviando, executar } = useAcao();

  const obrigatorios: Campo[] = perfil === 'ALUNO'
    ? ['nome', 'email', 'senha', 'matricula', 'cursoId']
    : ['nome', 'email', 'senha', 'siape', 'titulacao', 'areaAtuacao', ...(externo ? ['instituicaoOrigem' as const] : [])];
  const erroDe = (campo: Campo) => {
    if (!validar || !obrigatorios.includes(campo)) return undefined;
    if (!form[campo].trim()) return 'Campo obrigatório.';
    return campo === 'email' && !/^\S+@\S+\.\S+$/.test(form.email.trim()) ? 'E-mail inválido.' : undefined;
  };
  const campo = (name: Campo, label: string) => ({
    name, label, value: form[name], error: erroDe(name),
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setValidar(true);
    const incompleto = obrigatorios.some((c) => !form[c].trim()) || !/^\S+@\S+\.\S+$/.test(form.email.trim());
    if (incompleto) return;
    const ok = await executar(() => pedirCadastro({
      nome: form.nome.trim(), email: form.email.trim().toLowerCase(), senha: form.senha, perfil, criadoEm: agoraIso(),
      dadosCadastro: perfil === 'ALUNO'
        ? { matricula: form.matricula.trim(), cursoId: Number(form.cursoId) }
        : {
          siape: form.siape.trim(), titulacao: form.titulacao as Titulacao, areaAtuacao: form.areaAtuacao.trim(),
          externo, instituicaoOrigem: externo ? form.instituicaoOrigem.trim() : '',
        },
    }), 'Pedido enviado.');
    if (ok) setEnviado(true);
  }

  if (enviado) {
    return (
      <>
        <Alert variant="success">Pedido enviado. Você poderá entrar depois que o coordenador aprovar.</Alert>
        <Button className="w-100" onClick={onVoltar}>Voltar ao login</Button>
      </>
    );
  }

  return (
    <>
      <h2 className="h3 fw-bold">Cadastrar</h2>
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem?.tipo === 'danger' && <Alert variant="danger">{mensagem.texto}</Alert>}
      <form onSubmit={enviar} noValidate>
        <Select label="Sou" name="perfil" value={perfil}
          onChange={(e) => { setPerfil(e.target.value as 'ALUNO' | 'PROFESSOR'); setValidar(false); }}
          options={[{ value: 'ALUNO', label: 'Aluno' }, { value: 'PROFESSOR', label: 'Professor' }]} />
        <Input {...campo('nome', 'Nome')} />
        <Input {...campo('email', 'E-mail')} type="email" />
        <Input {...campo('senha', 'Senha')} type="password" />
        {perfil === 'ALUNO' ? (
          <>
            <Input {...campo('matricula', 'Matrícula')} />
            {cursos?.length === 0 && <Alert variant="warning">Ainda não há cursos cadastrados. Procure a coordenação.</Alert>}
            <Select {...campo('cursoId', 'Curso')} placeholder="Selecione…" options={(cursos ?? []).map((c) => ({ value: c.id, label: c.nome }))} />
          </>
        ) : (
          <>
            <Input {...campo('siape', 'SIAPE')} />
            <Select {...campo('titulacao', 'Titulação')} placeholder="Selecione…"
              options={['ESPECIALISTA', 'MESTRE', 'DOUTOR'].map((t) => ({ value: t, label: t }))} />
            <Input {...campo('areaAtuacao', 'Área de atuação')} />
            <Checkbox label="Membro externo à instituição" name="externo" checked={externo} onChange={(e) => setExterno(e.target.checked)} />
            {externo && <Input {...campo('instituicaoOrigem', 'Instituição de origem')} />}
          </>
        )}
        <Button type="submit" className="w-100" disabled={enviando}>Enviar pedido</Button>
        <Button variant="link" className="w-100" onClick={onVoltar}>Voltar ao login</Button>
      </form>
    </>
  );
}
