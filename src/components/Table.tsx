import type { ReactNode } from 'react';

export interface Coluna<T> {
  header: string;
  render: (item: T) => ReactNode;
}

interface TableProps<T> {
  columns: Coluna<T>[];
  data: T[];
  renderActions?: (item: T) => ReactNode;
  rowClassName?: (item: T) => string;
  vazio?: string;
}

export default function Table<T extends { id: number }>({ columns, data, renderActions, rowClassName, vazio = 'Nenhum registro.' }: TableProps<T>) {
  if (data.length === 0) return <p className="text-secondary mb-0">{vazio}</p>;
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr className="small">
            {columns.map((c) => <th key={c.header} className="text-secondary">{c.header}</th>)}
            {renderActions && <th className="text-secondary">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.id} className={rowClassName?.(item)}>
              {columns.map((c) => <td key={c.header}>{c.render(item)}</td>)}
              {renderActions && <td><div className="d-flex gap-1">{renderActions(item)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
