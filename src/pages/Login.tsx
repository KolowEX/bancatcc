import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Checkbox from '../components/Checkbox';
import Input from '../components/Input';
import Cadastro from './Cadastro';
import { useAcao } from '../hooks/useAcao';

export default function Login() {
  const { entrar } = useAuth();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(true);
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [ajuda, setAjuda] = useState(false);
  const [cadastrando, setCadastrando] = useState(false);
  const { mensagem, enviando, executar } = useAcao();

  async function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos = {
      email: /^\S+@\S+\.\S+$/.test(email) ? undefined : 'Informe um e-mail válido.',
      senha: senha ? undefined : 'Informe a senha.',
    };
    setErros(novos);
    if (novos.email || novos.senha) return;
    navegar('/', { replace: true });
    await executar(() => entrar(email, senha, lembrar), 'Bem-vindo!');
  }

  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <div className="col-lg-6 login-lado text-white d-flex flex-column justify-content-center p-5">
          <h1 className="fw-bold"><i className="bi bi-mortarboard-fill me-2" />BancaTCC</h1>
          <p className="fs-5 opacity-75" style={{ maxWidth: 420 }}>
            Agende sua banca de TCC, envie o PDF e acompanhe a avaliação em um só lugar.
          </p>
          <ul className="list-unstyled opacity-75">
            {['Envio versionado do PDF', 'Agendamento com checagem de conflitos', 'Avaliação e ata digitais'].map((t) => (
              <li key={t} className="mb-2"><i className="bi bi-check-circle me-2" />{t}</li>
            ))}
          </ul>
        </div>
        <div className="col-lg-6 d-flex align-items-center justify-content-center p-4">
          <Card className="w-100 login-card">
            {cadastrando ? <Cadastro onVoltar={() => setCadastrando(false)} /> : <>
            <h2 className="h3 fw-bold mb-0">Entrar</h2>
            <p className="text-secondary">Use seu e-mail institucional</p>
            {mensagem?.tipo === 'danger' && <Alert variant="danger">{mensagem.texto}</Alert>}
            {ajuda && <Alert variant="info">Procure a coordenação do curso para redefinir sua senha.</Alert>}
            <form onSubmit={aoEnviar} noValidate>
              <Input label="E-mail" name="email" type="email" value={email} error={erros.email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="Senha" name="senha" type="password" value={senha} error={erros.senha} onChange={(e) => setSenha(e.target.value)} />
              <div className="d-flex justify-content-between align-items-start">
                <Checkbox label="Lembrar-me" name="lembrar" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
                <Button variant="link" className="p-0" onClick={() => setAjuda(true)}>Esqueci minha senha</Button>
              </div>
              <Button type="submit" size="lg" className="w-100" disabled={enviando}>Entrar</Button>
            </form>
            <Button variant="outline-primary" className="w-100 mt-2" onClick={() => setCadastrando(true)}>Cadastrar</Button>
            </>}
          </Card>
        </div>
      </div>
    </div>
  );
}
