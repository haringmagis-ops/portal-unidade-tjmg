# Apps Script da planilha do portal

Três arquivos, colados num projeto do Apps Script **dentro da planilha** do portal (Extensões › Apps Script):

| Arquivo | O que faz |
|---|---|
| `Unidade.gs` | `instalarPortal()` (cria abas, agenda de despachos, chave e gatilhos), `registrarEndereco()`, `conferirInstalacao()`, leitura da aba Unidade, pedidos de assinatura e indicações da OAB |
| `Despachos.gs` | `doPost`: todas as gravações vindas do portal (despachos, avisos, providências, compromissos, preparo, fotos, conferência, acessos…) e os e-mails automáticos |
| `Codigo.gs` | cópia da agenda do gabinete para a aba Pauta (a cada 15 min), notícias dos tribunais e o mural (`doGet`) |

Passo a passo em [`../docs/ROTEIRO-DO-AGENTE.md`](../docs/ROTEIRO-DO-AGENTE.md), Etapa 3.

Ao alterar qualquer arquivo daqui no modelo, registre em `CHANGELOG.md` com "Apps Script: sim": as unidades precisam colar de novo e publicar uma nova versão.
