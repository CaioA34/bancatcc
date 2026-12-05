import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar, { menus } from './components/Sidebar';
import type { PerfilUsuario } from './models/Usuario';
import EnvioPdf from './pages/EnvioPdf';
import Login from './pages/Login';
import Orientandos from './pages/Orientandos';
import PainelAluno from './pages/PainelAluno';
import Periodos from './pages/Periodos';
import Professores from './pages/Professores';
import Salas from './pages/Salas';
import { authService } from './services/authService';

// Só deixa entrar o usuário logado do perfil da rota; os outros vão para o login ou para a própria tela inicial.
function Layout({ perfil }: { perfil: PerfilUsuario }) {
  const navigate = useNavigate();
  const usuario = authService.usuarioLogado();
  if (!usuario) return <Navigate to="/login" replace />;
  if (usuario.perfil !== perfil) return <Navigate to={menus[usuario.perfil][0].rota} replace />;

  function sair() {
    authService.sair();
    navigate('/login');
  }

  return (
    <div className="d-flex flex-column flex-md-row min-vh-100">
      <Sidebar perfil={perfil} />
      <div className="flex-grow-1 bg-light">
        <Navbar usuario={usuario} onSair={sair} />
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
      </Route>
      <Route path="/professor" element={<Layout perfil="PROFESSOR" />}>
        <Route index element={<Orientandos />} />
      </Route>
      <Route path="/coordenador" element={<Layout perfil="COORDENADOR" />}>
        <Route path="salas" element={<Salas />} />
        <Route path="periodos" element={<Periodos />} />
        <Route path="professores" element={<Professores />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
