# CLAUDE.md — Instruções do projeto Aderência (Programação Semanal NPE)

## Visão geral do projeto
- Aplicação web estática (PWA): `index.html`, `sw.js` (service worker), `manifest.webmanifest`.
- `firebase-config.js`: configuração do Firebase do cliente web (projeto `aderenciapacrec`).
  Essa configuração é pública por natureza (fica exposta no navegador); a segurança depende
  das regras do Firestore/Auth. Não acrescente a este arquivo chaves de serviço, tokens
  administrativos ou senhas.
- `icons/` e `imagens/`: ícones do PWA e logotipos.

# 11. Integração obrigatória com GitHub

O GitHub é o repositório oficial de versionamento e armazenamento do projeto.

Sempre que concluir uma solicitação que envolva criação, alteração ou exclusão de arquivos, siga este procedimento:

### 11.1 Antes de enviar
- Verifique todos os arquivos criados, alterados ou excluídos.
- Confira se as alterações estão de acordo com a solicitação.
- Execute as verificações e testes possíveis.
- Confira se nenhum arquivo contém senhas, tokens ou credenciais privadas.
- Não envie arquivos temporários, dependências desnecessárias ou arquivos de ambiente.

### 11.2 Envio ao GitHub
Após validar as alterações:

1. Identifique as modificações com git status.
2. Revise as diferenças com git diff.
3. Adicione os arquivos pertinentes ao controle de versão.
4. Crie um commit com mensagem descritiva.
5. Faça push para o repositório GitHub.
6. Confirme se o envio foi realizado com sucesso.

### 11.3 Regras de segurança
- Nunca sobrescreva alterações existentes sem verificar seu conteúdo.
- Nunca utilize push forçado.
- Nunca exclua arquivos do repositório sem necessidade.
- Nunca envie credenciais ou informações privadas.
- Não altere a branch principal diretamente sem autorização.
- Prefira trabalhar em uma branch de desenvolvimento e abrir Pull Request quando disponível.
- Preserve o histórico de versões do projeto.

### 11.3.1 Autorização de merge na branch principal
O responsável pelo projeto autorizou (em 04/12/2026) o merge na `main` ao final de cada solicitação, sem necessidade de nova confirmação:

- Trabalhe em uma branch de desenvolvimento, faça commit e push nela.
- Abra um Pull Request para a `main` e faça o merge (merge comum, preservando o histórico; nunca rebase ou push forçado).
- Só faça o merge depois de concluir e validar a alteração e se o PR não tiver conflitos.
- Após o merge, atualize a branch de desenvolvimento com a `main`.
- Após o merge, aguarde o deploy do GitHub Pages (workflow "pages build and deployment" do commit do merge concluído com sucesso, consultado via `gh api repos/NPEanalytics/aderencia/actions/runs`) e confirme no site publicado (`https://npeanalytics.github.io/aderencia/sw.js` com a versão nova); só então avise no relatório que o site está no ar.
- Faça alterações somente quando solicitado; não altere o site por iniciativa própria.
- Pergunte antes de agir quando o pedido for ambíguo, envolver exclusão de arquivos/funcionalidades ou puder afetar dados no Firebase.

### 11.3.2 Conta compartilhada — confirmação do destino do pedido
A conta do Claude é usada por mais de uma pessoa, e outra pessoa pode pedir alterações para um projeto diferente. Por isso:

- Só altere este repositório quando o pedido se referir claramente a este site: "Aderência", "Programação Semanal", "NPE", `aderencia` ou a funcionalidades/telas que existem neste projeto.
- Se o pedido não deixar claro que é para este site (ex.: menciona outro projeto, outro sistema, telas ou funcionalidades que não existem aqui, ou é genérico demais), **não altere nada**: pergunte primeiro se o pedido é para o site "Programação Semanal | NPE" (repositório `NPEanalytics/aderencia`).
- Na dúvida, pergunte. Nunca presuma que um pedido é para este site.
- Esta regra evita enganos; ela não substitui contas separadas como forma de controle de acesso.

### 11.4 Atualização dos arquivos
- Todo arquivo novo que fizer parte do projeto deverá ser incluído no GitHub.
- Todo arquivo modificado deverá ter sua versão atualizada no GitHub.
- Arquivos excluídos mediante autorização deverão ter a exclusão registrada no GitHub.
- Não envie alterações parciais ou inconsistentes.
- Agrupe as alterações relacionadas à mesma solicitação em um commit.

### 11.5 Relatório obrigatório (curto)
Ao finalizar cada solicitação, informe em no máximo 3 linhas:

- O que mudou (arquivos e resumo) e o teste feito.
- Commit (hash curto) e link do Pull Request mergeado.
- Qualquer falha, pendência ou risco (só se houver).

Seja breve em todas as respostas para economizar uso: sem explicações longas, sem repetir o que o usuário já sabe.

### 11.6 Falha no envio
Se não conseguir acessar o GitHub ou realizar o push:

- Não declare o envio como concluído.
- Informe o erro encontrado.
- Preserve as alterações localmente.
- Oriente como resolver o problema de autenticação ou conexão.

### REGRA FUNDAMENTAL

Toda alteração concluída e validada deve ser registrada no GitHub.

Fluxo obrigatório:

ANÁLISE → PLANEJAMENTO → IMPLEMENTAÇÃO → TESTES → COMMIT → PUSH → RELATÓRIO.

## Pendências do responsável (auxiliar quando ele pedir; feitas no console, não no código)
Ao ser pedido auxílio com segurança, guiar passo a passo e lembrar também do item 4:
1. **App Check/reCAPTCHA removido do site** (a pedido do responsável, 05/12/2026: o reCAPTCHA dava erro 400 e bloqueava tudo). No console, App Check do Cloud Firestore e do Authentication deve ficar **Desaplicado (Unenforce)**; se for "Aplicar", o site para de carregar.
2. **Restringir a chave da API**: Google Cloud Console → APIs e serviços → Credenciais → chave do navegador → Restrições de aplicativo → Referenciadores HTTP (domínio do site, `aderenciapacrec.firebaseapp.com/*`, `aderenciapacrec.web.app/*`). Não muda nada no site.
3. **Sem login, nada**: as regras do Firestore não devem ter `allow read` ou `allow write` sem `request.auth != null` (todas as coleções exigem login: planejador, ponto ou colaborador).
4. **Setas desligadas**: apagar das regras o bloco `match /presenca/{id}` (o site não usa mais).

Notas de economia (Firebase plano gratuito, sem custos): semanas divididas por aba (05/12/2026): `semanas/{wid}` = diária (o ponto grava aqui), `config/wm_{wid}` = cabeçalho (rev e lista de abas), `config/wp_{wid}_{aba}` = cada aba; cada pessoa só escuta a aba que está vendo; semanas no formato antigo são convertidas sozinhas com cópia intacta em `config/bkp_{wid}` (se precisar voltar o site para a versão anterior, remontar `semanas/{wid}` a partir das partes antes); semanas carregadas sob demanda (lista em `config/semIdx`); `config/site` separado em `config/efetivos`, `config/ferias`, `config/lista`, `config/slaHist`, `config/semIdx`, `config/postits` (post-its sem escuta ao vivo: lidos ao abrir o site e ao entrar no Início; ao gravar, junta com a versão do servidor); fotos das atividades ficam no Firebase (sincronizadas) até 4 semanas depois que a semana acaba, depois saem do Firebase e ficam só no PC de quem anexou (07/12/2026; semanas que já tinham sido limpas pela regra antiga, marcadas `fl` no semIdx, recebem de volta as fotos guardadas em cada PC, uma vez por aparelho).

Leitura econômica (07/12/2026): `config/ver` = carimbo por documento (`{v:{chave:carimbo}}`), trocado na mesma gravação (batch/transação) de cada documento gravado pelos planejadores; cada aparelho guarda em `localStorage` (`progsem-ver`) o carimbo da última leitura e só baixa do servidor o que mudou (senão usa o cache do Firebase). Só o `config/ver` fica escutando ao vivo; continuam ao vivo a diária (`semanas/{wid}`, o ponto grava nela sem carimbo), a tela de ponto e o celular do efetivo. Fotos: chave `fotos/{wid}` + lista de ids em `progsem-fids-{wid}`. Regras: planejadores precisam ler/gravar `config/ver` (já coberto por `config/*` dos planejadores). Se o `config/ver` falhar, o site volta sozinho para as escutas ao vivo.

Tela de ponto (adm, 08/12/2026): também lança/tira férias, licença e atestado (grava `config/ferias`). Regra necessária: em `match /config/{doc}`, `allow write: if liberado() || (ponto() && doc == 'ferias');`. Como o ponto não grava o carimbo do `config/ver`, os planejadores escutam `config/ferias` ao vivo.

Bibliotecas externas com SRI (08/12/2026): os `<script>` do Firebase (gstatic 10.12.2), o jsPDF e o XLSX levam `integrity` (sha384) + `crossorigin`. Ao trocar a versão de qualquer uma, recalcule o hash (`curl -s URL | openssl dgst -sha384 -binary | base64`), senão o navegador bloqueia o arquivo. Registros de `config/ferias` malformados são ignorados ao ler (`ferOk`).

Temas por data (10/12/2026, só visual): bloco no fim do `index.html` entre `<!-- ===== TEMAS POR DATA` e `FIM DOS TEMAS ===== -->` (`temaDe`). Natal 1 a 30/12; Ano Novo 31/12 a 03/01; Halloween 24 a 31/10; Páscoa do Domingo de Ramos ao de Páscoa; Dia do Trabalhador 01/05; Festa Junina 1 a 30/06; Copa do Mundo só em ano de Copa (2030, 2034…): quando a tabela sair, preencher `COPA` com os dias de jogo do Brasil (sem lista vale 11/06 a 19/07). Prévia: `?tema=natal|anonovo|halloween|pascoa|trabalhador|junina|copa`. Para tirar um tema, apague-o do `CFG`/`temaDe`; para tirar todos, apague o bloco inteiro. Aumente a versão do `sw.js`.

Backup por período (10/12/2026; sem automação, a pedido do responsável: ele vai definir outra lógica): menu da engrenagem (Configurações) → Backup. "Exportar período (JSON)" (`bExpJ`) baixa todas as semanas do período de medição SLA (21 a 20) da semana aberta. "Arquivar período" (`bArq`, só planejador; período fechado e com semana do período seguinte) faz o backup (pasta escolhida ou Downloads; cópia no IndexedDB `progsem-bkp` desse PC) e pergunta se tira do banco; se sim, as semanas saem do Firebase (semanas, abas, fotos), o resumo do SLA fica em `config/slaHist` e `config/site.arq[fim]` guarda a lista para a "pastinha" nas abas de semana (`manter:1` = respondeu não). A pastinha / "Abrir backup (JSON)" abre o .json só no computador (nada vai para o banco); o planejador pode "Editar" e "Gravar arquivo" (substitui o .json; sem esse recurso no navegador, baixa de novo). Em edição o `DB` vira um objeto que recusa qualquer gravação. Nada disso roda sozinho.

Widget do Windows 11 "Atividade de hoje" (11/12/2026): só no Edge, com o site instalado como app (Windows 11 → painel de Widgets → "+" → Programação NPE). Definido em `manifest.webmanifest` (`widgets`), modelo Adaptive Card em `widgets/hoje.json`, dados padrão em `widgets/hoje-dados.json`, prévia em `widgets/screenshot.png`. Não lê o Firebase: o site (`widgetSalva`, a cada 1 min com o site aberto) grava no cache `progsem-widget` deste PC as atividades de hoje e dos próximos 6 dias com equipe escalada, por equipe (via `xdDados(dia,eq)`); o `sw.js` monta o card (botões LTREC/LTPAC, setas ◀ ▶ quando há mais de uma atividade; estado na chave `estado`).

Modo mini (12/12/2026): `index.html?mini=1` (menu lateral → "Modo mini", ou atalho do app instalado) abre uma janela pequena só com o card da atividade de hoje (`renderMini`, dados de `xdDados(hoje,eq)`), botões LTREC/LTPAC (`progsem-mini-eq`), setas ◀ ▶ e "Fixar por cima" (janela sempre visível, `documentPictureInPicture`, Edge/Chrome). Não grava a tela escolhida (`progsem-view`). Conta como mais uma janela do site aberta (mesmas escutas da diária).
