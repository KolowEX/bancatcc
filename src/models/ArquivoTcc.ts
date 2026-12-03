export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';
export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPor: number; // usuarioId
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  caminhoStorage: string;
  mimeType: string;
  tamanhoBytes: number;
  hashSha256: string;
  enviadoEm: string;
  status: StatusArquivo;
  observacao?: string;
  conteudoBase64?: string; // bônus: apenas arquivos pequenos
}

export type NovoArquivo = Omit<ArquivoTcc, 'id'>;

export const TAMANHO_MAXIMO = 20 * 1024 * 1024;

/** RF07: devolve a mensagem de erro, ou null quando o arquivo é aceito. */
export function validarPdf(arquivo: { name: string; type: string; size: number }): string | null {
  const ehPdf = arquivo.name.toLowerCase().endsWith('.pdf') && (arquivo.type === 'application/pdf' || arquivo.type === '');
  if (!ehPdf) return 'Arquivo inválido: envie somente arquivos .pdf.';
  if (arquivo.size === 0) return 'O arquivo está vazio.';
  if (arquivo.size > TAMANHO_MAXIMO) return 'O arquivo passa do limite de 20 MB.';
  return null;
}

export function proximaVersao(arquivos: ArquivoTcc[]): number {
  return arquivos.reduce((maior, a) => Math.max(maior, a.versao), 0) + 1;
}
