# Portal da Unidade TJMG

Modelo de portal interno para unidades judiciárias do Tribunal de Justiça de Minas Gerais: fila de pedidos de assinatura, pauta, avisos, providências, preparo de audiências, equipe e área da advocacia. Pode ser instalado por qualquer unidade, sem programar, com a ajuda do Claude.

- **Para quem vai instalar:** [`docs/GUIA-DO-USUARIO.md`](docs/GUIA-DO-USUARIO.md)
- **Para o Claude que conduz a instalação:** [`docs/ROTEIRO-DO-AGENTE.md`](docs/ROTEIRO-DO-AGENTE.md)
- **Skill do Claude:** [`skill/portal-unidade-tjmg/SKILL.md`](skill/portal-unidade-tjmg/SKILL.md)
- **Apps Script da planilha:** [`apps-script/`](apps-script/)
- **Novidades:** [`CHANGELOG.md`](CHANGELOG.md)

## Como funciona

| Peça | Onde fica | Quem é dono |
|---|---|---|
| Site (Next.js) | cópia deste repositório no GitHub da unidade, publicada na Vercel | a unidade |
| Dados | uma planilha Google da unidade (abas Unidade, Acessos, Pendentes, Avisos…) | a unidade |
| Gravações e e-mails | Apps Script dentro da planilha, publicado como app da Web | a unidade |

Nada que identifica a unidade fica no código: nome, comarca, sigla, endereço, e-mails e agenda vêm da aba **Unidade** da planilha. Por isso todas as unidades usam o mesmo código e recebem as melhorias do modelo toda semana (workflow `.github/workflows/atualizar-do-modelo.yml`).

## Regras

- Uso interno. **Nunca** publicar peças processuais, documentos ou dados de partes: só número do processo e tipo de ato.
- Recomenda-se ouvir a área de TI do TJMG antes da instalação.
- Este repositório é público e não contém dados de nenhuma unidade. As cópias das unidades devem ser **privadas**.

## Desenvolvimento

```bash
npm install
npm run dev   # sem variáveis de ambiente, abre em modo demonstração em http://localhost:3000
```

As variáveis estão em [`.env.example`](.env.example). Next.js 16: leia `AGENTS.md` antes de alterar o código.
