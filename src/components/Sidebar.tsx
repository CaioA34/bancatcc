import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../models/Usuario';

// O primeiro item de cada perfil é a tela inicial dele.
export const menus: Record<PerfilUsuario, { rota: string; texto: string }[]> = {
  ALUNO: [
    { rota: '/aluno', texto: 'Início' },
    { rota: '/aluno/tcc', texto: 'Meu TCC / PDF' },
    { rota: '/aluno/banca', texto: 'Solicitar banca' },
  ],
  PROFESSOR: [
    { rota: '/professor', texto: 'Orientandos' },
    { rota: '/professor/bancas', texto: 'Minhas bancas' },
  ],
  COORDENADOR: [
    { rota: '/coordenador', texto: 'Agenda de bancas' },
    { rota: '/coordenador/salas', texto: 'Salas' },
    { rota: '/coordenador/periodos', texto: 'Períodos letivos' },
    { rota: '/coordenador/professores', texto: 'Professores' },
    { rota: '/coordenador/cursos', texto: 'Cursos' },
    { rota: '/coordenador/alunos', texto: 'Alunos' },
  ],
};

interface SidebarProps {
  perfil: PerfilUsuario;
}

export default function Sidebar({ perfil }: SidebarProps) {
  return (
    <nav className="bg-primary-subtle p-3" style={{ minWidth: 220 }}>
      <h5 className="mb-4">BancaTCC</h5>
      <ul className="nav nav-pills flex-column">
        {menus[perfil].map((item) => (
          <li className="nav-item" key={item.rota}>
            <NavLink end to={item.rota} className="nav-link">{item.texto}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
