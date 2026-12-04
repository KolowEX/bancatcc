import { Link } from 'react-router-dom';

interface NavbarProps {
  periodo?: string;
  nome: string;
  perfil: string;
  inicial: string;
  naoLidas: number;
  onSair: () => void;
}

export default function Navbar({ periodo, nome, perfil, inicial, naoLidas, onSair }: NavbarProps) {
  return (
    <header className="navbar topbar bg-white border-bottom px-4">
      <div className="small text-secondary">
        Período letivo <span className="badge text-bg-light border ms-1">{periodo ?? '—'}</span>
      </div>
      <div className="d-flex align-items-center gap-3">
        <Link to="/notificacoes" className="position-relative text-body fs-5" aria-label={`Notificações: ${naoLidas} não lidas`}>
          <i className="bi bi-bell" />
          {naoLidas > 0 && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-danger small">{naoLidas}</span>}
        </Link>
        <div className="text-end lh-sm">
          <div className="fw-bold">{nome}</div>
          <div className="small text-secondary">{perfil}</div>
        </div>
        <span className="avatar rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center">{inicial}</span>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onSair}>Sair</button>
      </div>
    </header>
  );
}
