// Regras que alteram mais de uma coleção (mudanças de status e notificações).
import { arquivoService } from './arquivoService';
import { ataService, avaliacaoService, bancaService, membroService } from './bancaService';
import { notificacaoService } from './notificacaoService';
import { periodoService } from './periodoService';
import { tccService } from './tccService';
import { carregarBase } from './dadosService';
import { calcularNotaFinal, calcularResultado, conflitoDeSala } from '../models/Banca';
import type { Banca, BancaComMembros, NovaBanca } from '../models/Banca';
import { ehTitular } from '../models/MembroBanca';
import type { MembroBanca, NovoMembro } from '../models/MembroBanca';
import type { NovaAvaliacao } from '../models/Avaliacao';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { agoraIso, dataHora, nota } from '../models/formatos';

async function exigirSalaLivre(banca: Pick<Banca, 'salaId' | 'dataHoraInicio' | 'duracaoMinutos'>, ignorarId?: number) {
  if (conflitoDeSala(banca, await bancaService.listar(), ignorarId)) {
    throw new Error('Sala ocupada nesse horário. Escolha outra sala ou outro horário.');
  }
}

async function avisarParticipantes(banca: BancaComMembros, mensagem: string, tipo: 'AGENDAMENTO' | 'RESULTADO') {
  const base = await carregarBase();
  const tcc = base.tccs.find((t) => t.id === banca.tccId);
  const destinatarios = [
    base.usuarioDoAluno(tcc?.alunoId),
    ...banca.membrosBanca.map((m) => base.usuarioDoProfessor(m.professorId)),
  ];
  for (const id of destinatarios) {
    if (id) await notificacaoService.enviar(id, tipo, mensagem, banca.id);
  }
}

/** RF09 */
export async function decidirArquivo(arquivo: ArquivoTcc, aprovar: boolean) {
  await arquivoService.atualizar(arquivo.id, { status: aprovar ? 'APROVADO_ORIENTADOR' : 'REJEITADO' });
  const base = await carregarBase();
  const tcc = base.tccs.find((t) => t.id === arquivo.tccId);
  if (!tcc) return;
  if (aprovar && arquivo.tipo === 'PRE_BANCA' && ['EM_ANDAMENTO', 'REPROVADO'].includes(tcc.status)) {
    await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' });
  }
  if (aprovar && arquivo.tipo === 'VERSAO_FINAL' && ['APROVADO', 'APROVADO_COM_RESSALVAS'].includes(tcc.status)) {
    await tccService.atualizar(tcc.id, { status: 'CONCLUIDO' });
  }
  const usuarioId = base.usuarioDoAluno(tcc.alunoId);
  if (usuarioId) {
    const acao = aprovar ? 'aprovou' : 'rejeitou';
    await notificacaoService.enviar(usuarioId, 'ENVIO_ARQUIVO', `Seu orientador ${acao} o PDF (v${arquivo.versao}).`);
  }
}

/** RF10 e RF11 */
export async function solicitarBanca(dados: NovaBanca, membros: NovoMembro[]) {
  const tcc = await tccService.buscarPorId(dados.tccId);
  if (tcc.status !== 'APTO_BANCA') throw new Error('O TCC precisa estar APTO_BANCA.');
  const existentes = await bancaService.listar(`?tccId=${dados.tccId}`);
  if (existentes.some((b) => b.status !== 'CANCELADA' && b.status !== 'REALIZADA')) {
    throw new Error('Já existe uma solicitação de banca em aberto para este TCC.');
  }
  await exigirSalaLivre(dados);
  const banca = await bancaService.criar(dados);
  const base = await carregarBase();
  for (const membro of membros) {
    await membroService.criar({ ...membro, bancaId: banca.id });
    const usuarioId = base.usuarioDoProfessor(membro.professorId);
    if (usuarioId && membro.statusConvite === 'PENDENTE') {
      await notificacaoService.enviar(usuarioId, 'CONVITE', `Convite para banca em ${dataHora(banca.dataHoraInicio)}.`, banca.id);
    }
  }
}

function exigirEmAberto(banca: Banca) {
  if (banca.status === 'REALIZADA' || banca.status === 'CANCELADA') {
    throw new Error(`A banca já está ${banca.status} e não pode ser alterada.`);
  }
}

/** Quando um titular recusa, o suplente assume o papel dele. */
export async function responderConvite(banca: BancaComMembros, membro: MembroBanca, aceitar: boolean) {
  if (banca.status !== 'SOLICITADA' && banca.status !== 'REAGENDADA') {
    throw new Error('O convite só pode ser respondido antes da confirmação.');
  }
  await membroService.atualizar(membro.id, { statusConvite: aceitar ? 'ACEITO' : 'RECUSADO', respondidoEm: agoraIso() });
  const suplente = banca.membrosBanca.find((m) => m.papel === 'SUPLENTE' && m.statusConvite !== 'RECUSADO');
  if (!aceitar && ehTitular(membro) && suplente) {
    await membroService.atualizar(suplente.id, { papel: membro.papel });
    await membroService.atualizar(membro.id, { papel: 'SUPLENTE' });
  }
}

/** RF12 */
export async function confirmarBanca(banca: BancaComMembros) {
  if (banca.status !== 'SOLICITADA' && banca.status !== 'REAGENDADA') {
    throw new Error('Só é possível confirmar uma banca solicitada ou reagendada.');
  }
  if (banca.membrosBanca.some((m) => ehTitular(m) && m.statusConvite !== 'ACEITO')) {
    throw new Error('Todos os membros titulares precisam aceitar o convite antes da confirmação.');
  }
  await exigirSalaLivre(banca, banca.id);
  await bancaService.atualizar(banca.id, { status: 'CONFIRMADA' });
  await tccService.atualizar(banca.tccId, { status: 'AGENDADO' });
  await avisarParticipantes(banca, `Banca confirmada para ${dataHora(banca.dataHoraInicio)}.`, 'AGENDAMENTO');
}

export async function reagendarBanca(banca: BancaComMembros, dataHoraInicio: string, salaId?: number) {
  exigirEmAberto(banca);
  await exigirSalaLivre({ ...banca, dataHoraInicio, salaId }, banca.id);
  await bancaService.atualizar(banca.id, { status: 'REAGENDADA', dataHoraInicio, salaId });
  await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
  await avisarParticipantes(banca, `Banca reagendada para ${dataHora(dataHoraInicio)}.`, 'AGENDAMENTO');
}

export async function cancelarBanca(banca: BancaComMembros) {
  exigirEmAberto(banca);
  await bancaService.atualizar(banca.id, { status: 'CANCELADA' });
  await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
  await avisarParticipantes(banca, `A banca de ${dataHora(banca.dataHoraInicio)} foi cancelada.`, 'AGENDAMENTO');
}

/** RF13, RF14 e RF16: quando o último titular avalia, a banca é encerrada. */
export async function registrarAvaliacao(banca: BancaComMembros, avaliacao: NovaAvaliacao) {
  if (banca.status !== 'CONFIRMADA') throw new Error('Só é possível avaliar uma banca CONFIRMADA.');
  const anteriores = await avaliacaoService.listar(`?membroBancaId=${avaliacao.membroBancaId}`);
  if (anteriores.length > 0) throw new Error('Você já registrou sua avaliação.');
  await avaliacaoService.criar(avaliacao);

  const titulares = new Set(banca.membrosBanca.filter(ehTitular).map((m) => m.id));
  const registradas = (await avaliacaoService.listar()).filter((a) => titulares.has(a.membroBancaId));
  if (registradas.length < titulares.size) return;

  const notaFinal = calcularNotaFinal(registradas);
  const resultado = calcularResultado(registradas);
  const periodo = await periodoService.atual();
  await bancaService.atualizar(banca.id, {
    status: 'REALIZADA',
    notaFinal,
    resultado,
    prazoCorrecoes: resultado === 'APROVADO_COM_RESSALVAS' ? periodo?.prazoEnvioVersaoFinal : undefined,
  });
  await tccService.atualizar(banca.tccId, { status: resultado });
  await ataService.criar({ bancaId: banca.id, caminhoPdf: `/bancas/${banca.id}/ata`, geradaEm: agoraIso(), assinada: false });
  await avisarParticipantes(banca, `Resultado da banca: ${resultado} (nota ${nota(notaFinal)}).`, 'RESULTADO');
}
