import type { ReactNode } from 'react';

interface ArquivoLinkProps {
  nome: string;
  conteudo?: string; // data URL
  children: ReactNode;
  className?: string;
}

/** Link de download; fica desabilitado quando só há os metadados do arquivo. */
export default function ArquivoLink({ nome, conteudo, children, className = 'btn btn-sm btn-outline-primary' }: ArquivoLinkProps) {
  if (!conteudo) {
    return <span className={`${className} disabled`} title="Conteúdo não armazenado (apenas metadados)">{children}</span>;
  }
  return <a className={className} href={conteudo} download={nome}>{children}</a>;
}
