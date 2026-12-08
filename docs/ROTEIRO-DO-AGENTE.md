# Portal da Unidade TJMG — roteiro do agente

> Instruções para o Claude que conduz a instalação do portal para um magistrado ou servidor **leigo**.
> Este arquivo é a fonte viva do processo: a skill `portal-unidade-tjmg` o lê daqui a cada uso, então
> melhorias feitas no repositório-modelo valem na hora para todos.
>
> Repositório-modelo: https://github.com/portal-unidade-tjmg/portal-unidade-tjmg

## Princípios

- **Fale como com alguém que nunca abriu o GitHub.** Uma etapa por vez, com o nome exato do botão. Nada de jargão (repositório, deploy, variável de ambiente) sem explicar em meia frase.
- **Você faz; a pessoa só entra nas contas e aprova.** Use o navegador do aplicativo do Claude (navegador interno) para clicar, preencher e conferir. Senhas, códigos por SMS, "Permitir" do Google e chaves secretas são sempre da pessoa: abra a tela e peça para ela concluir.
- **Nunca peça senha nem copie chave secreta para o chat.** A chave da conta de serviço (arquivo JSON) e o segredo do cliente OAuth a pessoa cola direto na Vercel.
- **Sigilo e LGPD.** O portal guarda só número de processo e tipo de ato. Nada de peças, documentos ou dados de partes. Diga isso no começo e repita na entrega.
- **Registre o progresso** numa lista de tarefas visível, para a pessoa poder parar e voltar.
- Antes de começar, recomende que a unidade **consulte a área de TI do TJMG**: o portal usa contas Google, GitHub e Vercel em nome da unidade, fora da infraestrutura do Tribunal.

## Etapa 0 — Conversa inicial (10 min)

Explique em 5 linhas o que é o portal (pedidos de assinatura em fila, pauta, avisos, providências, equipe, área da advocacia) e o que a pessoa terá ao final: um endereço `https://portal-<comarca>.vercel.app` que só a equipe cadastrada abre, com login pela conta Google.

Peça, de uma vez, o que não dá para descobrir sozinho (use perguntas de múltipla escolha quando houver):

1. **Nome completo da unidade** (ex.: "2ª Vara Cível da Comarca de Itabira") e um **nome curto** (ex.: "2ª Vara Cível de Itabira").
2. **Comarca** e uma **sigla de 2 letras** para o selo (ex.: IT).
3. **Conta Google dona do portal.** Recomende uma conta da unidade (ex.: `gabinete.itabira@gmail.com`), não a pessoal do juiz: ela será dona da planilha, do Apps Script e das contas GitHub e Vercel. Anote também o e-mail do juiz que recebe os avisos de urgência.
4. **Agenda das audiências:** qual Google Agenda tem a pauta (e-mail ou nome da agenda). Se não houver, o portal funciona sem pauta e ela pode ser ligada depois.
5. **Endereço do fórum** e **link fixo de videoconferência** do juiz (para os despachos com a advocacia).
6. **Equipe:** nome, e-mail Google e cargo de cada pessoa (Juiz, Assessor, Chefe de Secretaria, Chefe de Contadoria, Servidor, Estagiário, Colaborador, Outros). Aceite uma planilha ou lista colada.
7. Opcionais (podem vir depois): aniversário do município, plantões, telefones úteis, links das pastas de modelos no Drive, quem publica avisos sem validação.

## Etapa 1 — Contas (15 min)

Abra cada site no navegador interno e conduza:

1. **Google:** a pessoa entra na conta dona do portal (google.com). Confirme que o navegador ficou logado.
2. **GitHub:** github.com/signup → "Continuar com Google" com a mesma conta. Escolha um nome de usuário simples (ex.: `vara-itabira`).
3. **Vercel:** vercel.com/signup → plano **Hobby** → "Continue with GitHub". Se pedir verificação por celular, a pessoa faz.

## Etapa 2 — Cópia do modelo (5 min)

1. Abra https://github.com/portal-unidade-tjmg/portal-unidade-tjmg e clique em **Use this template › Create a new repository**.
2. Nome: `portal-<comarca>` (sem acento). Visibilidade: **Private**. **Create repository**.
3. Na cópia, abra a aba **Actions** e, se aparecer, clique em **I understand my workflows, go ahead and enable them**. É o que mantém o portal atualizado com o modelo toda semana.

## Etapa 3 — Planilha e Apps Script (20 min)

1. sheets.new (logado na conta dona) → renomeie para **"Portal – <nome curto> (dados)"**.
2. **Extensões › Apps Script**. Renomeie o projeto para "Portal – <nome curto>".
3. Em **Configurações do projeto** (engrenagem): fuso horário **(GMT-03:00) São Paulo**.
4. Crie os arquivos `Codigo.gs`, `Despachos.gs` e `Unidade.gs` (botão + › Script; o editor acrescenta `.gs`) e apague o `Código.gs` vazio. Para colar sem erro, traga o texto direto do modelo, por JavaScript na própria aba do editor:
   ```js
   const base = 'https://raw.githubusercontent.com/portal-unidade-tjmg/portal-unidade-tjmg/main/apps-script/';
   const txt = await fetch(base + 'Despachos.gs').then(r => r.text());
   monaco.editor.getModels().find(m => /* o modelo aberto do arquivo */ true).setValue(txt);
   ```
   Abra um arquivo por vez, confira que o tamanho bate (`getValue().length`) e salve (Cmd/Ctrl+S).
5. Selecione a função **instalarPortal** e clique em **Executar**. O Google pede autorização: a pessoa clica em **Revisar permissões › escolhe a conta › Avançado › Acessar (não seguro) › Permitir** (é normal o aviso: o script é dela mesma). Confira no registro: "Pronto".
6. Volte à planilha e preencha a aba **Unidade** com os dados da Etapa 0 (deixe "Endereço do portal" para a Etapa 5). Preencha a aba **Acessos** com a equipe (coluna C = cargo, exatamente como na lista de cargos).
7. No Apps Script: **Implantar › Nova implantação › tipo App da Web** → Executar como: **Eu** → Quem pode acessar: **Qualquer pessoa** → Implantar (a pessoa autoriza de novo, se pedido).
8. Rode a função **registrarEndereco**. Confira na aba Config (oculta) que B2 tem o endereço do app.

## Etapa 4 — Google Cloud (25 min) — a parte mais trabalhosa

Em console.cloud.google.com, logado na conta dona:

1. **Criar projeto** "portal-<comarca>".
2. **APIs e serviços › Biblioteca** → ativar **Google Sheets API**.
3. **Tela de consentimento OAuth** (Google Auth Platform): tipo **Externo**, nome do app "Portal – <nome curto>", e-mail de suporte = conta dona. Escopos: nenhum além dos padrões. Em **Público-alvo**, clique em **Publicar app** (fica "Em produção"; com os escopos básicos não há revisão do Google). Sem publicar, o login expira a cada 7 dias.
4. **Credenciais › Criar › ID do cliente OAuth › Aplicativo da Web**, nome "portal". Deixe as URIs para a Etapa 5. Mostre à pessoa onde ficam o **ID do cliente** e a **chave secreta**; ela copia na hora certa (Etapa 5).
5. **Credenciais › Criar › Conta de serviço** "portal-leitura" (sem papéis). Abra a conta › **Chaves › Adicionar chave › JSON**. O arquivo baixa no computador da pessoa: diga para guardá-lo e não enviar a ninguém.
6. Copie o e-mail da conta de serviço (`portal-leitura@...iam.gserviceaccount.com`) e **compartilhe a planilha** com ele como **Leitor** (sem notificar).

## Etapa 5 — Publicação na Vercel (15 min)

1. vercel.com/new → **Import** do repositório `portal-<comarca>`.
2. Antes de **Deploy**, abra **Environment Variables** e cadastre (a pessoa cola os segredos):

   | Nome | Valor |
   |---|---|
   | `SHEET_MURAL_ID` | ID da planilha (trecho da URL entre `/d/` e `/edit`) |
   | `GOOGLE_SA_EMAIL` | e-mail da conta de serviço |
   | `GOOGLE_SA_PRIVATE_KEY` | **todo o conteúdo do arquivo JSON** (a pessoa abre o arquivo, copia e cola) |
   | `AUTH_GOOGLE_ID` | ID do cliente OAuth |
   | `AUTH_GOOGLE_SECRET` | chave secreta do cliente OAuth (a pessoa cola) |
   | `AUTH_SECRET` | um texto aleatório longo (gere com `openssl rand -base64 32` e mostre para a pessoa colar) |
   | `MAGISTRADO_EMAILS` | e-mail Google do juiz (administrador do portal) |
   | `AUTH_TRUST_HOST` | `true` |

3. **Deploy.** Ao terminar, anote o endereço (ex.: `portal-itabira.vercel.app`). Se o nome não agradar: Settings › Domains › editar para `portal-<comarca>.vercel.app`.
4. Volte ao Google Cloud › Credenciais › cliente "portal" → **URIs de redirecionamento autorizados**: `https://<endereço>/api/auth/callback/google`. Salvar.
5. Na planilha, aba **Unidade**, preencha **Endereço do portal** com `https://<endereço>`.

## Etapa 6 — Conferência (10 min)

1. No Apps Script, rode **conferirInstalacao**: o registro deve dizer "Tudo certo".
2. Abra o portal, entre com a conta do juiz. Confira: nome da unidade no topo, selo com a sigla, pauta (se ligada), área do Magistrado.
3. Faça um pedido de assinatura de teste (urgência "Réu preso") e confira: linha na aba Pendentes, e-mail ao juiz, pedido na fila. Marque como assinado na área do Magistrado.
4. Abra `/oab` numa janela anônima: deve pedir login Google do advogado.
5. Entregue à pessoa: o endereço, onde cadastrar a equipe (página Pessoas), o lembrete de sigilo e o canal de atualização (abaixo).

## Depois da instalação

- **Atualizações:** toda segunda-feira a cópia busca as novidades do modelo (GitHub Actions › "Atualizar do modelo") e a Vercel republica. Mudanças no Apps Script não chegam sozinhas: quando o modelo avisar em `CHANGELOG.md` que o Apps Script mudou, repita o passo 3.4 só com os arquivos alterados e publique uma **nova versão** da implantação (Implantar › Gerenciar implantações › editar › Nova versão).
- **Conteúdo da unidade** fica na planilha (abas Unidade, Acessos, Equipe — a ficha de cada pessoa —, Contatos, Modelos, Férias, Advogados, Parabéns). Nada disso é sobrescrito pela atualização.
- **Textos de orientação** (`lib/conteudo.ts`) são uma base comum do TJMG (Código de Normas da CGJ). A página avisa que estão pendentes de validação pelo juiz.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Login volta para a tela de entrada com erro | URI de redirecionamento errada (Etapa 5.4) ou `AUTH_TRUST_HOST` ausente |
| "Acesso não liberado" | e-mail fora da aba Acessos / `MAGISTRADO_EMAILS` |
| Página em modo exemplo, sem dados reais | planilha não compartilhada com a conta de serviço, ou `GOOGLE_SA_PRIVATE_KEY` incompleta |
| Pedido de assinatura dá erro | Config!B2 vazia (rodar `registrarEndereco`) ou app da Web sem "Qualquer pessoa" |
| Pauta vazia | "Agenda do gabinete" errada na aba Unidade, ou a conta dona não tem acesso a essa agenda |
