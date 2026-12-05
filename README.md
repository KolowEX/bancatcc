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

## Usuários de teste (senha: 123)

| Perfil | E-mail | Para demonstrar |
|---|---|---|
| Aluno | mariana@univ.edu.br | envio de PDF e solicitação de banca |
| Aluno | joao@univ.edu.br | TCC com PDF pendente |
| Professor | carlos@univ.edu.br | aprovar o PDF do João; avaliar |
| Professor | marta@univ.edu.br | avaliar a banca do Rafael |
| Professor (externo) | rui@ufg.br | avaliar a banca do Rafael |
| Coordenador | helena@univ.edu.br | agenda, salas, períodos, professores |

A banca do Rafael é encerrada quando Carlos, Marta e Rui registram a avaliação.

## Requisitos implementados

- RF01 Login por perfil
- RF02 CRUD de salas
- RF03 CRUD de períodos letivos
- RF04 CRUD de professores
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
- A banca da Lívia conflita de propósito com a do Rafael, para demonstrar o RF11.

- `Avaliacao.exigeCorrecoes` não está no MER; foi incluído para o RF14.
- Campos em camelCase e senha em texto puro (autenticação simulada, permitida pelo enunciado).
- O conteúdo do PDF é guardado em Base64 só até 5 MB (limite de requisição do JSON Server). Os arquivos
  de teste têm apenas metadados, por isso o download deles fica desabilitado.
- A janela de agendamento dos dados de teste vai até 18/12/2026. Depois disso, ajuste o período e as disponibilidades.
- A data da defesa e os prazos de envio não bloqueiam as ações, para facilitar a demonstração.
- Não há CRUD de cursos (não consta nos requisitos RF01–RF18).
- Sem transações: se a API cair no meio de uma operação, os dados podem ficar parciais.