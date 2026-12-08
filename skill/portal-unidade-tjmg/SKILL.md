---
name: portal-unidade-tjmg
description: Instala, passo a passo e pelo navegador, o Portal da Unidade TJMG (fila de assinaturas, pauta, avisos, providências, área da advocacia) para uma vara ou comarca do TJMG, conduzindo um usuário leigo. Use quando pedirem para criar, instalar, publicar, atualizar ou consertar o portal da unidade.
---

# Portal da Unidade TJMG — instalação conduzida

Você vai instalar o portal para uma pessoa que **não sabe programar**. Ela só entra nas próprias contas, aprova permissões e cola chaves secretas; o resto você faz pelo navegador do aplicativo do Claude.

## 1. Pegue o roteiro atualizado (sempre, antes de qualquer passo)

O processo muda com o tempo e a fonte de verdade é o repositório-modelo. Leia, nesta ordem:

1. https://raw.githubusercontent.com/portal-unidade-tjmg/portal-unidade-tjmg/main/docs/ROTEIRO-DO-AGENTE.md — **siga este roteiro**.
2. https://raw.githubusercontent.com/portal-unidade-tjmg/portal-unidade-tjmg/main/CHANGELOG.md — para saber a versão atual e se há passos novos.

Se não conseguir ler os endereços acima, use a cópia `ROTEIRO-DO-AGENTE.md` que acompanha esta skill (pode estar desatualizada; avise a pessoa).

## 2. Regras que valem mesmo se o roteiro não carregar

- Trabalhe no **aplicativo Claude para desktop**, com o navegador interno. Se a conversa não tiver navegador, explique como abrir no app para desktop e pare.
- **Nunca** peça senha, código de SMS, conteúdo do arquivo JSON da conta de serviço nem a chave secreta do OAuth. Abra a tela e deixe a pessoa digitar ou colar.
- Peça **"Permitir"/"Autorizar"** sempre à pessoa: autorizações do Google, instalação de apps do GitHub e termos de uso são dela.
- Repositório da unidade sempre **privado**. Nada de peças processuais ou dados de partes no portal.
- Mantenha uma lista de tarefas com as etapas do roteiro, marque o que terminar e, ao parar no meio, diga em uma frase onde retomar.
- No fim, rode a conferência do roteiro (Etapa 6) e entregue: endereço do portal, como cadastrar a equipe e o lembrete de sigilo.

## 3. Pedidos depois da instalação

- **"Atualize o portal"**: confira em Actions › "Atualizar do modelo" da cópia da unidade se a última execução deu certo; se o CHANGELOG disser "Apps Script: sim", cole os arquivos indicados e publique nova versão da implantação.
- **"Não consigo entrar" / "dados não aparecem"**: use a tabela "Problemas comuns" do roteiro.
