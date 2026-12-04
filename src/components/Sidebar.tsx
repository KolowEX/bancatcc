import { NavLink } from 'react-router-dom';

export interface ItemMenu {
  to: string;
  rotulo: string;
  icone: string;
}

interface SidebarProps {
  itens: ItemMenu[];
}

export default function Sidebar({ itens }: SidebarProps) {
  return (
    <aside className="sidebar p-2">
      <div className="text-white fs-5 fw-bold p-3"><i className="bi bi-mortarboard-fill me-2" />BancaTCC</div>
      <nav className="nav flex-row flex-md-column gap-1">
        {itens.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link">
            <i className={`bi bi-${item.icone} me-2`} />{item.rotulo}
          </NavLink>
        ))}
      </nav>
      <div className="small text-secondary p-3 d-none d-md-block">v1.0</div>
    </aside>
  );
}
