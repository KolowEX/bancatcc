import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import Layout from './components/Layout';
import Navbar from './components/Navbar';
import type { ItemMenu } from './components/Sidebar';
import { inicial } from './models/Usuario';
import type { PerfilUsuario, Usuario } from './models/Usuario';
import { periodoService } from './services/periodoService';
import { notificacaoService } from './services/notificacaoService';
import Login from './pages/Login';
import PainelAluno from './pages/PainelAluno';
import PainelProfessor from './pages/PainelProfessor';
import AgendaBancas from './pages/AgendaBancas';
import EnvioPdf from './pages/EnvioPdf';
import SolicitarBanca from './pages/SolicitarBanca';
import Orientandos from './pages/Orientandos';
import MinhasBancas from './pages/MinhasBancas';
import AvaliacaoBanca from './pages/AvaliacaoBanca';
import Disponibilidade from './pages/Disponibilidade';
import PainelCoordenador from './pages/PainelCoordenador';
import Salas from './pages/Salas';
import Periodos from './pages/Periodos';
import Usuarios from './pages/Usuarios';
import Cursos from './pages/Cursos';
import Notificacoes from './pages/Notificacoes';
import Ata from './pages/Ata';

const inicio: ItemMenu = { to: '/', rotulo: 'Início', icone: 'house' };
const avisos: ItemMenu = { to: '/notificacoes', rotulo: 'Notificações', icone: 'bell' };

const MENUS: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    inicio,
    { to: '/meu-tcc', rotulo: 'Meu TCC / PDF', icone: 'file-earmark-pdf' },
    { to: '/solicitar-banca', rotulo: 'Solicitar banca', icone: 'calendar-event' },
    avisos,
  ],
  PROFESSOR: [
    inicio,
    { to: '/orientandos', rotulo: 'Orientandos', icone: 'people' },
    { to: '/minhas-bancas', rotulo: 'Minhas bancas', icone: 'clipboard-check' },
    { to: '/disponibilidade', rotulo: 'Disponibilidade', icone: 'clock' },
    avisos,
  ],
  COORDENADOR: [
    inicio,
    { to: '/agenda', rotulo: 'Agenda de bancas', icone: 'calendar3' },
    { to: '/cursos', rotulo: 'Cursos', icone: 'journal-bookmark' },
    { to: '/salas', rotulo: 'Salas', icone: 'door-closed' },
    { to: '/periodos', rotulo: 'Períodos letivos', icone: 'calendar-range' },
    { to: '/usuarios', rotulo: 'Usuários', icone: 'people' },
  ],
};

const PERFIS: Record<PerfilUsuario, string> = { ALUNO: 'Aluno', PROFESSOR: 'Professor', COORDENADOR: 'Coordenador' };

function AreaLogada({ usuario, onSair }: { usuario: Usuario; onSair: () => void }) {
  const [periodo, setPeriodo] = useState<string>();
  const [naoLidas, setNaoLidas] = useState(0);
  const { pathname } = useLocation();

  useEffect(() => {
    periodoService.atual().then((p) => setPeriodo(p?.descricao)).catch(() => setPeriodo(undefined));
    notificacaoService
      .doUsuario(usuario.id)
      .then((lista) => setNaoLidas(lista.filter((n) => !n.lida).length))
      .catch(() => setNaoLidas(0));
  }, [pathname, usuario.id]);

  const topo = (
    <Navbar periodo={periodo} nome={usuario.nome} perfil={PERFIS[usuario.perfil]} inicial={inicial(usuario.nome)}
      naoLidas={naoLidas} onSair={onSair} />
  );

  return (
    <Layout itens={MENUS[usuario.perfil]} topo={topo}>
      <Routes>
        {usuario.perfil === 'ALUNO' && (
          <>
            <Route path="/" element={<PainelAluno />} />
            <Route path="/meu-tcc" element={<EnvioPdf />} />
            <Route path="/solicitar-banca" element={<SolicitarBanca />} />
          </>
        )}
        {usuario.perfil === 'PROFESSOR' && (
          <>
            <Route path="/" element={<PainelProfessor />} />
            <Route path="/orientandos" element={<Orientandos />} />
            <Route path="/minhas-bancas" element={<MinhasBancas />} />
            <Route path="/minhas-bancas/:id" element={<AvaliacaoBanca />} />
            <Route path="/disponibilidade" element={<Disponibilidade />} />
          </>
        )}
        {usuario.perfil === 'COORDENADOR' && (
          <>
            <Route path="/" element={<PainelCoordenador />} />
            <Route path="/agenda" element={<AgendaBancas />} />
            <Route path="/cursos" element={<Cursos />} />
            <Route path="/salas" element={<Salas />} />
            <Route path="/periodos" element={<Periodos />} />
            <Route path="/usuarios" element={<Usuarios />} />
          </>
        )}
        <Route path="/notificacoes" element={<Notificacoes />} />
        <Route path="/bancas/:id/ata" element={<Ata />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  const { usuario, sair } = useAuth();
  if (!usuario) return <Login />;
  return <AreaLogada key={usuario.id} usuario={usuario} onSair={sair} />;
}
