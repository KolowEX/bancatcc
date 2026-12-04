import type { ReactNode } from 'react';
import ArquivoLink from './ArquivoLink';
import Badge from './Badge';
import Table from './Table';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { dataHora, megabytes } from '../models/formatos';

interface HistoricoArquivosProps {
  arquivos: ArquivoTcc[];
  renderActions?: (arquivo: ArquivoTcc) => ReactNode;
}

/** RF08 */
export default function HistoricoArquivos({ arquivos, renderActions }: HistoricoArquivosProps) {
  return (
    <Table
      vazio="Nenhuma versão enviada."
      data={[...arquivos].sort((a, b) => b.versao - a.versao)}
      columns={[
        { header: 'Versão', render: (a) => `v${a.versao}` },
        { header: 'Tipo', render: (a) => a.tipo },
        { header: 'Enviado em', render: (a) => dataHora(a.enviadoEm) },
        { header: 'Tamanho', render: (a) => megabytes(a.tamanhoBytes) },
        { header: 'Status', render: (a) => <Badge>{a.status}</Badge> },
        {
          header: 'PDF',
          render: (a) => (
            <ArquivoLink nome={a.nomeOriginal} conteudo={a.conteudoBase64} className="btn btn-sm btn-link text-body">
              <i className="bi bi-download" aria-label={`Baixar v${a.versao}`} />
            </ArquivoLink>
          ),
        },
      ]}
      renderActions={renderActions}
    />
  );
}
