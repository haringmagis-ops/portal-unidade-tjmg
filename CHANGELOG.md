# Novidades do modelo

Cada linha diz o que mudou e se a unidade precisa fazer algo. **"Apps Script: sim"** significa que é preciso colar de novo os arquivos indicados de `apps-script/` e publicar uma nova versão do app da Web (o Claude faz isso pela skill).

## 2026-12-08 — versão 1.2

- **Painel de produtividade mais visual:** faixa de meses para escolher o período (ou o ano inteiro), indicadores com minigráfico de tendência e ritmo por dia útil, barras empilhadas por mês (decisão, despacho, sentença), composição por tipo, sistema e justiça, ranking por servidor, mapa de calor servidor × mês e conferência dos dados em etiquetas. Cada gráfico tem "Ver em tabela". Paleta conferida para daltonismo.
- O mapa de calor mostra só a equipe do **Gabinete** (setor na página Pessoas, mesmo sem minutas) e quem lançou minuta; ninguém mais.
- Texto do painel: "só o juiz e a assessoria veem esta página".
- **O que a unidade precisa fazer:** nada. Apps Script: **não**.

## 2026-12-08 — versão 1.1

- **Pessoas** (menu, só o juiz): ficha única por pessoa na aba **Equipe** (acesso, aniversário, setor, cargo, vínculo, atribuições, quem assume na ausência, ramal, WhatsApp, foto, observação), com as férias da aba Férias; a aba **Acessos** é mantida em sincronia. Aba **Advogados** para cadastrar, editar e remover advogados locais. A página Equipe passa a ler a ficha (e não mostra mais e-mails).
- **Parabéns:** faixa para quem faz aniversário, cartão "Dar parabéns" para os colegas e tela **Aniversários** na área do Magistrado (confirmar cada pessoa, aprovar texto personalizado, vetar mensagens, escolher a moderação). Só aparece para quem tem e-mail na ficha e foi confirmado.
- **Produtividade** (menu, só para quem vê): painel do gabinete para o juiz e o assessor do juiz, com totais por mês, tipo de documento, sistema, justiça e servidor e a conferência dos dados. Painéis da Secretaria e dos oficiais de justiça reservados (em preparação).
- **O que a unidade precisa fazer:**
  - Apps Script: **sim** — colar de novo `Despachos.gs` e `Unidade.gs` e publicar uma nova versão do app da Web.
  - Na aba **Unidade**, acrescentar a linha **Planilha de produtividade do gabinete** (link da planilha de minutas), se quiser o painel. A planilha precisa estar acessível à conta dona do Apps Script.
  - Cadastrar os aniversários e completar as fichas na página **Pessoas** (a aba Aniversariantes continua valendo para a lista do mês enquanto a ficha não tiver datas).

## 2026-12-08 — versão 1.0

- Primeira versão pública.
- Dados da unidade na aba **Unidade** da planilha; pedidos de assinatura e indicações da OAB gravados direto na planilha (sem formulário do Google).
- Apps Script: instalação nova (`Codigo.gs`, `Despachos.gs`, `Unidade.gs`).
