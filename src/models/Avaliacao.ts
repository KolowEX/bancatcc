export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number; // 0 a 10
  parecer: string;
  exigeCorrecoes: boolean; // campo adicional ao MER, necessário para o RF14
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

export const CRITERIOS = [
  { chave: 'texto', rotulo: 'Texto e fundamentação', maximo: 3 },
  { chave: 'metodologia', rotulo: 'Metodologia e resultados', maximo: 4 },
  { chave: 'oral', rotulo: 'Apresentação oral', maximo: 2 },
  { chave: 'arguicao', rotulo: 'Arguição', maximo: 1 },
] as const;
