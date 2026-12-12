import { useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar, { menus } from './components/Sidebar';
import type { PerfilUsuario } from './models/Usuario';
import AgendaBancas from './pages/AgendaBancas';
import Alunos from './pages/Alunos';
import AvaliacaoBanca from './pages/AvaliacaoBanca';
import Cursos from './pages/Cursos';
import EnvioPdf from './pages/EnvioPdf';
import Login from './pages/Login';
import MinhasBancas from './pages/MinhasBancas';
import Orientandos from './pages/Orientandos';
import PainelAluno from './pages/PainelAluno';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import Salas from './pages/Salas';
import SolicitarBanca from './pages/SolicitarBanca';
import { authService } from './services/authService';
import { periodoService } from './services/periodoService';

// Só deixa entrar o usuário logado do perfil da rota; os outros vão para o login ou para a própria tela inicial.
function Layout({ perfil }: { perfil: PerfilUsuario }) {
  const navigate = useNavigate();
  const usuario = authService.usuarioLogado();
  const [periodo, setPeriodo] = useState('');

  // A barra do topo mostra o período letivo mais recente.
  async function carregarPeriodo() {
    try {
      const [ultimo] = await periodoService.listar('?_sort=inicioAgendamento&_order=desc&_limit=1');
      setPeriodo(ultimo?.descricao ?? '');
    } catch {
      setPeriodo('');
    }
  }

  useEffect(() => {
    carregarPeriodo();
  }, []);

  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.perfil !== perfil) return <Navigate to={menus[usuario.perfil][0].rota} replace />;

  function sair() {
    authService.sair();
    navigate('/login');
  }

  return (
    <div className="d-flex flex-column flex-md-row min-vh-100">
      <Sidebar perfil={perfil} />
      {/* Fundo cinza-azulado do Figma. */}
      <div className="flex-grow-1" style={{ background: '#f4f6fb' }}>
        <Navbar usuario={usuario} periodo={periodo} onSair={sair} />
        <main className="container-fluid p-4"><Outlet /></main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/aluno" element={<Layout perfil="ALUNO" />}>
        <Route index element={<PainelAluno />} />
        <Route path="tcc" element={<EnvioPdf />} />
        <Route path="banca" element={<SolicitarBanca />} />
      </Route>
      <Route path="/professor" element={<Layout perfil="PROFESSOR" />}>
        <Route index element={<Orientandos />} />
        <Route path="bancas" element={<MinhasBancas />} />
        <Route path="bancas/:membroId" element={<AvaliacaoBanca />} />
      </Route>
      <Route path="/coordenador" element={<Layout perfil="COORDENADOR" />}>
        <Route index element={<AgendaBancas />} />
        <Route path="salas" element={<Salas />} />
        <Route path="periodos" element={<Periodos />} />
        <Route path="professores" element={<Professores />} />
        <Route path="cursos" element={<Cursos />} />
        <Route path="alunos" element={<Alunos />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
