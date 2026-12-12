import type { Usuario } from '../models/Usuario';
import Button from './Button';

interface NavbarProps {
  usuario: Usuario;
  periodo: string;
  onSair: () => void;
}

export default function Navbar({ usuario, periodo, onSair }: NavbarProps) {
  const perfil = usuario.perfil.charAt(0) + usuario.perfil.slice(1).toLowerCase();
  return (
    <header className="navbar bg-white border-bottom px-4 py-2">
      <span className="small text-muted">
        {periodo && <>Período letivo <span className="badge text-bg-light border ms-1">{periodo}</span></>}
      </span>
      <div className="d-flex align-items-center gap-3">
        <div className="text-end lh-sm">
          <div className="fw-semibold small">{usuario.nome}</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{perfil}</div>
        </div>
        <span className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-semibold"
          style={{ width: 36, height: 36 }}>
          {usuario.nome.charAt(0)}
        </span>
        <Button variant="outline-secondary" size="sm" onClick={onSair}>
          <i className="bi bi-box-arrow-right me-1"></i>Sair
        </Button>
      </div>
    </header>
  );
}
