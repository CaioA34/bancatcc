import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';

// O primeiro item de cada perfil é a tela inicial dele.
export const menus: Record<PerfilUsuario, { rota: string; texto: string; icone: string }[]> = {
  ALUNO: [
    { rota: '/aluno', texto: 'Início', icone: 'bi-house' },
    { rota: '/aluno/tcc', texto: 'Meu TCC / PDF', icone: 'bi-file-earmark-text' },
    { rota: '/aluno/banca', texto: 'Solicitar banca', icone: 'bi-calendar-plus' },
  ],
  PROFESSOR: [
    { rota: '/professor', texto: 'Orientandos', icone: 'bi-people' },
    { rota: '/professor/bancas', texto: 'Minhas bancas', icone: 'bi-clipboard-check' },
  ],
  COORDENADOR: [
    { rota: '/coordenador', texto: 'Agenda de bancas', icone: 'bi-calendar-week' },
    { rota: '/coordenador/salas', texto: 'Salas', icone: 'bi-door-open' },
    { rota: '/coordenador/periodos', texto: 'Períodos letivos', icone: 'bi-calendar-range' },
    { rota: '/coordenador/professores', texto: 'Professores', icone: 'bi-person-badge' },
    { rota: '/coordenador/cursos', texto: 'Cursos', icone: 'bi-mortarboard' },
    { rota: '/coordenador/alunos', texto: 'Alunos', icone: 'bi-people' },
  ],
};

interface SidebarProps {
  perfil: PerfilUsuario;
}

export default function Sidebar({ perfil }: SidebarProps) {
  return (
    // Azul-marinho do menu lateral do Figma.
    <nav className="p-3 text-white" style={{ minWidth: 240, background: '#1b2a4a' }}>
      <h5 className="mb-4 px-2"><i className="bi bi-mortarboard-fill me-2"></i>BancaTCC</h5>
      <ul className="nav flex-column gap-1">
        {menus[perfil].map((item) => (
          <li className="nav-item" key={item.rota}>
            <NavLink end to={item.rota}
              className={({ isActive }) => `nav-link rounded ${isActive ? 'text-white bg-white bg-opacity-10' : 'text-white-50'}`}>
              <i className={`bi ${item.icone} me-2`}></i>{item.texto}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
