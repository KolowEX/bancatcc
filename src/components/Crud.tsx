import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from './Alert';
import Button from './Button';
import Card from './Card';
import Checkbox from './Checkbox';
import Input from './Input';
import Modal from './Modal';
import PageHeader from './PageHeader';
import Select from './Select';
import type { Opcao } from './Select';
import Table from './Table';
import type { Coluna } from './Table';
import type { Mensagem } from '../hooks/useAcao';

export type Valores = Record<string, string | boolean>;

export interface Campo {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'email' | 'password' | 'checkbox' | 'select';
  options?: Opcao[];
  opcional?: boolean;
}

interface CrudProps<T> {
  titulo: string;
  campos: Campo[];
  itens: T[];
  colunas: Coluna<T>[];
  paraValores: (item?: T) => Valores;
  validar?: (valores: Valores, id?: number) => Record<string, string>;
  onSalvar: (valores: Valores, item?: T) => Promise<boolean>;
  onExcluir: (item: T) => void;
  mensagem: Mensagem | null;
  enviando: boolean;
}

/** Tela de cadastro (lista + formulário em modal); quem chama os services é a página. */
export default function Crud<T extends { id: number }>(props: CrudProps<T>) {
  const { titulo, campos, itens, colunas, paraValores, validar, onSalvar, onExcluir, mensagem, enviando } = props;
  const [edicao, setEdicao] = useState<{ item?: T; valores: Valores } | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});

  const abrir = (item?: T) => {
    setErros({});
    setEdicao({ item, valores: paraValores(item) });
  };
  const alterar = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, type, value } = e.target;
    const novo = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setEdicao((atual) => atual && { ...atual, valores: { ...atual.valores, [name]: novo } });
  };

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!edicao) return;
    const faltando = Object.fromEntries(campos
      .filter((c) => !c.opcional && c.type !== 'checkbox' && !String(edicao.valores[c.name] ?? '').trim())
      .map((c) => [c.name, 'Campo obrigatório.']));
    const encontrados = { ...validar?.(edicao.valores, edicao.item?.id), ...faltando };
    setErros(encontrados);
    if (Object.keys(encontrados).length === 0 && (await onSalvar(edicao.valores, edicao.item))) setEdicao(null);
  }

  return (
    <>
      <PageHeader title={titulo}><Button onClick={() => abrir()}>Novo</Button></PageHeader>
      {mensagem && !edicao && <Alert variant={mensagem.tipo}>{mensagem.texto}</Alert>}
      <Card>
        <Table data={itens} columns={colunas} renderActions={(item) => (
          <>
            <Button size="sm" variant="outline-primary" onClick={() => abrir(item)}>Editar</Button>
            <Button size="sm" variant="outline-danger" disabled={enviando}
              onClick={() => window.confirm('Excluir este registro?') && onExcluir(item)}>Excluir</Button>
          </>
        )} />
      </Card>
      <Modal show={edicao !== null} title={edicao?.item ? 'Editar' : 'Novo'} onClose={() => setEdicao(null)}>
        {edicao && (
          <form onSubmit={salvar} noValidate>
            {mensagem?.tipo === 'danger' && <Alert variant="danger">{mensagem.texto}</Alert>}
            {campos.map((c) => {
              if (c.type === 'checkbox') {
                return <Checkbox key={c.name} label={c.label} name={c.name} checked={Boolean(edicao.valores[c.name])} onChange={alterar} />;
              }
              const comum = { label: c.label, name: c.name, value: String(edicao.valores[c.name] ?? ''), onChange: alterar, error: erros[c.name] };
              return c.type === 'select'
                ? <Select key={c.name} {...comum} options={c.options ?? []} placeholder="Selecione…" />
                : <Input key={c.name} {...comum} type={c.type} />;
            })}
            <Button type="submit" disabled={enviando}>Salvar</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
