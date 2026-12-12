# BancaTCC

Agendamento de banca de TCC e envio do PDF — React, TypeScript, Bootstrap 5 e JSON Server.

## Integrantes

- Caio Almeida

## Como executar

```bash
npm install
npm run api   # API em http://localhost:3001
npm run dev   # aplicação em http://localhost:5173
```

Com o `db.json` apagado ou vazio, o `npm run api` recria as coleções e o login pede para criar o coordenador. Depois, cadastre curso, sala, período, professores e alunos pelo menu do coordenador.

## Usuários de teste (senha `123`)

| Perfil | E-mail |
|---|---|
| Coordenador | helena@email |
| Professor | carlos@email, marta@email, rui@ufg.br (externo), ana.reis@email |
| Aluno | mariana@email (TCC apto para banca), livia@email (banca confirmada), pedro@email (PDF pendente) |

## Requisitos

| RF | | RF | |
|---|---|---|---|
| 01 Login | ✅ | 10 Solicitar banca | ✅ |
| 02 Salas | ✅ | 11 Conflito de sala | ✅ |
| 03 Períodos letivos | ✅ | 12 Agenda de bancas | ✅ |
| 04 Professores | ✅ | 13 Registrar avaliação | ✅ |
| 05 Cadastrar TCC | ✅ | 14 Calcular resultado | ✅ |
| 06 Enviar PDF | ✅ | 15 Disponibilidade | ❌ |
| 07 Validar arquivo | ✅ | 16 Gerar ata | ❌ |
| 08 Histórico de versões | ✅ | 17 Notificações | ❌ |
| 09 Aprovar/rejeitar PDF | ✅ | 18 Painel inicial | ❌ |

Fora do MER: `avaliacoes.exigeCorrecoes`, usado pelo RF14 para decidir APROVADO_COM_RESSALVAS.
