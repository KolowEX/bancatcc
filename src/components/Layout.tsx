import type { ReactNode } from 'react';
import Sidebar from './Sidebar';
import type { ItemMenu } from './Sidebar';

interface LayoutProps {
  itens: ItemMenu[];
  topo: ReactNode;
  children: ReactNode;
}

export default function Layout({ itens, topo, children }: LayoutProps) {
  return (
    <div className="d-flex flex-column flex-md-row min-vh-100">
      <Sidebar itens={itens} />
      <div className="flex-grow-1 min-w-0" style={{ minWidth: 0 }}>
        {topo}
        <main className="container-fluid p-4">{children}</main>
      </div>
    </div>
  );
}
