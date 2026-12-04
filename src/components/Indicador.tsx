import Card from './Card';

interface IndicadorProps {
  rotulo: string;
  valor: number | string;
  cor?: 'warning' | 'primary' | 'success' | 'danger' | 'body';
}

export default function Indicador({ rotulo, valor, cor = 'body' }: IndicadorProps) {
  return (
    <div className="col-6 col-lg">
      <Card className="h-100">
        <div className="small text-secondary">{rotulo}</div>
        <div className={`fs-2 fw-bold text-${cor}`}>{valor}</div>
      </Card>
    </div>
  );
}
