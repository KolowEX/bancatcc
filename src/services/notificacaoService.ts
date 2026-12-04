import { crud } from './api';
import type { Notificacao, TipoNotificacao } from '../models/Notificacao';
import { agoraIso } from '../models/formatos';

const base = crud<Notificacao>('notificacoes');

export const notificacaoService = {
  ...base,
  doUsuario: (usuarioId: number) => base.listar(`?usuarioId=${usuarioId}&_sort=enviadaEm&_order=desc`),
  enviar: (usuarioId: number, tipo: TipoNotificacao, mensagem: string, bancaId?: number) =>
    base.criar({ usuarioId, tipo, mensagem, bancaId, lida: false, enviadaEm: agoraIso() }),
};
