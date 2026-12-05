import type { Usuario } from '../models/Usuario';
import Button from './Button';

interface NavbarProps {
  usuario: Usuario;
  onSair: () => void;
}

export default function Navbar({ usuario, onSair }: NavbarProps) {
  return (
    <header className="navbar bg-white border-bottom px-4">
      <span className="navbar-text">
        <strong>{usuario.nome}</strong> <small className="text-muted">· {usuario.perfil}</small>
      </span>
      <Button variant="outline-secondary" size="sm" onClick={onSair}>Sair</Button>
    </header>
  );
}
