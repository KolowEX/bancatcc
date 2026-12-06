// Autocadastro: o pedido fica no usuário até o coordenador aprovar ou recusar.
import { alunoService, usuarioService } from './usuarioService';
import { professorService } from './professorService';
import type { Usuario } from '../models/Usuario';

/** Impede e-mail, matrícula ou SIAPE repetidos, inclusive entre pedidos pendentes. */
async function exigirUnicos(pedido: Pick<Usuario, 'email' | 'dadosCadastro'>, ignorarId?: number) {
  const [usuarios, alunos, professores] = await Promise.all([
    usuarioService.listar(), alunoService.listar(), professorService.listar(),
  ]);
  const outros = usuarios.filter((u) => u.id !== ignorarId);
  const { matricula, siape } = pedido.dadosCadastro ?? {};
  if (outros.some((u) => u.email.toLowerCase() === pedido.email)) throw new Error('E-mail já cadastrado.');
  if (matricula && (alunos.some((a) => a.matricula === matricula) || outros.some((u) => u.dadosCadastro?.matricula === matricula))) {
    throw new Error('Matrícula já cadastrada.');
  }
  if (siape && (professores.some((p) => p.siape === siape) || outros.some((u) => u.dadosCadastro?.siape === siape))) {
    throw new Error('SIAPE já cadastrado.');
  }
}

export async function pedirCadastro(pedido: Omit<Usuario, 'id' | 'ativo' | 'pendente'>) {
  await exigirUnicos(pedido);
  await usuarioService.criar({ ...pedido, ativo: false, pendente: true });
}

/** Só um pedido pendente pode ser aprovado ou recusado; nunca um usuário já ativo. */
async function exigirPedido(id: number): Promise<Usuario> {
  const atual = await usuarioService.buscarPorId(id);
  if (atual.pendente !== true || atual.perfil === 'COORDENADOR') throw new Error('Este usuário não é um pedido pendente.');
  return atual;
}

export async function aprovarCadastro(pedido: Usuario) {
  const usuario = await exigirPedido(pedido.id);
  await exigirUnicos(usuario, usuario.id);
  const d = usuario.dadosCadastro ?? {};
  if (usuario.perfil === 'ALUNO') {
    await alunoService.criar({ usuarioId: usuario.id, matricula: d.matricula!, cursoId: d.cursoId! });
  } else {
    await professorService.criar({
      usuarioId: usuario.id, siape: d.siape!, titulacao: d.titulacao!, areaAtuacao: d.areaAtuacao!,
      externo: Boolean(d.externo), instituicaoOrigem: d.instituicaoOrigem ?? '',
    });
  }
  await usuarioService.atualizar(usuario.id, { ativo: true, pendente: false, dadosCadastro: null });
}

export async function recusarCadastro(pedido: Usuario) {
  await usuarioService.excluir((await exigirPedido(pedido.id)).id);
}
