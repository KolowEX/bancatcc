# BancaTCC

Agendamento de banca de TCC e envio do PDF (React, TypeScript, Bootstrap 5 e JSON Server).

**Integrante:** Igor Nascimento Balduíno

## Como executar

Requer Node.js 20.19+ ou 22.12+.

    npm install
    npm run api    # terminal 1: API em http://localhost:3001
    npm run dev    # terminal 2: aplicação em http://localhost:5173

`npm run build` verifica os tipos e gera a versão de produção.

Se o `db.json` for apagado, `npm run api` o recria a partir de `db.seed.json`.

## Usuário de teste

O `db.json` começa apenas com o coordenador: **helena@univ.edu.br**, senha **123**. Os demais dados são cadastrados pela aplicação:

1. Coordenador: curso, período letivo, sala e usuários (alunos e ao menos 3 professores).
2. Professores: disponibilidade.
3. Aluno: TCC e envio do PDF. Orientador: aprovação.
4. Aluno: solicitação da banca. Professores: aceite do convite. Coordenador: confirmação.
5. Professores: avaliação.

Dados de exemplo completos estão em `db.exemplo.json` (senha 123). Para usá-los, copie-o sobre o `db.json`.

## Autocadastro

Na tela de login, o botão **Cadastrar** envia um pedido de aluno ou professor. O acesso só é liberado depois que o coordenador
aprova em **Usuários → Solicitações**. O curso precisa existir antes do cadastro de um aluno.

## Requisitos implementados

- RF01 Login por perfil
- RF02 CRUD de salas
- RF03 CRUD de períodos letivos
- RF04 CRUD de professores
- Cadastro de usuários de todos os perfis pelo coordenador (menu "Usuários"), com persistência no `db.json`
- RF05 Cadastro de TCC (aluno sem TCC, em "Meu TCC / PDF")
- RF06 Envio de PDF com versionamento
- RF07 Validação: somente PDF de até 20 MB
- RF08 Histórico de versões
- RF09 Aprovar ou rejeitar PDF
- RF10 Solicitação de banca
- RF11 Conflito de sala
- RF12 Agenda com filtro, confirmar, reagendar e cancelar
- RF13 Registro de avaliação
- RF14 Cálculo da nota final e do resultado
- RF15 Disponibilidade dos professores (bônus; horários indisponíveis aparecem riscados e bloqueados, como no protótipo)
- RF16 Ata imprimível (bônus)
- RF17 Notificações (bônus)
- RF18 Painel inicial (bônus)

## Estrutura

`components/` interface reutilizável · `models/` tipos e regras puras · `pages/` telas ·
`services/` acesso à API (`fluxoService.ts` concentra as mudanças de status) · `hooks/` carregamento e gravação.

## Decisões e limitações

- O orientador vem como presidente por padrão, mas o aluno pode escolher outro professor.
- A banca só é confirmada com todos os titulares aceitos. Se um titular recusa, o suplente assume o papel;
  sem suplente, o coordenador cancela a banca.
- A nota é a soma de quatro critérios do protótipo: texto (3), metodologia (4), apresentação (2) e arguição (1).
- Em `db.exemplo.json`, a banca da Lívia conflita de propósito com a do Rafael, para demonstrar o RF11.

- `Avaliacao.exigeCorrecoes` não está no MER; foi incluído para o RF14.
- Campos em camelCase e senha em texto puro (autenticação simulada, permitida pelo enunciado).
- O conteúdo do PDF é guardado em Base64 só até 5 MB (limite de requisição do JSON Server). Os arquivos
  de exemplo têm apenas metadados, por isso o download deles fica desabilitado.
- A janela de agendamento dos dados de exemplo vai até 18/12/2026. Depois disso, ajuste o período e as disponibilidades.
- A data da defesa e os prazos de envio não bloqueiam as ações, para facilitar a demonstração.
- O coordenador também mantém os cursos (menu "Cursos").
- Sem transações: se a API cair no meio de uma operação, os dados podem ficar parciais.