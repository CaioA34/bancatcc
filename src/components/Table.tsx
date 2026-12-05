import type { ReactNode } from 'react';

interface Coluna<T> {
  titulo: string;
  valor: (item: T) => ReactNode;
}

interface TableProps<T> {
  columns: Coluna<T>[];
  data: T[];
  renderActions?: (item: T) => ReactNode;
}

export default function Table<T extends { id: number }>({ columns, data, renderActions }: TableProps<T>) {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle">
        <thead>
          <tr>
            {columns.map((c) => <th key={c.titulo}>{c.titulo}</th>)}
            {renderActions && <th>Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.id}>
              {columns.map((c) => <td key={c.titulo}>{c.valor(item)}</td>)}
              {renderActions && <td><div className="d-flex gap-2">{renderActions(item)}</div></td>}
            </tr>
          ))}
          {data.length === 0 && (
            <tr><td colSpan={columns.length + 1} className="text-muted">Nenhum registro encontrado.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
