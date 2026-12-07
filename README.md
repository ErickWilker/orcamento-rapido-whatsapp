# Orçamento Rápido para WhatsApp

App estático (HTML + CSS + JavaScript puro) para o vendedor montar um orçamento em menos de 1 minuto, direto do celular no balcão, e enviar **pronto e formatado** pelo WhatsApp do cliente.

## O problema que resolve

Cliente pede orçamento no WhatsApp. Se a resposta demora — porque o vendedor precisa abrir a planilha, somar na calculadora, formatar o texto — o cliente fecha com o concorrente que respondeu primeiro. **Orçamento lento é venda perdida.**

Com este app, o fluxo vira: escolher os itens → conferir o total → apertar **"Enviar no WhatsApp"**. A mensagem já sai formatada, com itens, total, validade e um fechamento ("é só responder APROVADO"). E cada orçamento enviado fica no histórico, para acompanhar quem aprovou, quem está pendente e quanto já foi aprovado no mês.

## Como rodar

Não precisa instalar nada, nem de internet depois de baixado:

1. Abra o arquivo **`index.html`** no navegador (celular ou computador).
2. Pronto. Os dados ficam salvos no próprio aparelho (localStorage do navegador) e o app funciona **offline**.

> Sem API externa, sem chave paga, sem cadastro.

## Como demonstrar para um cliente em 2 minutos

1. **(20 seg)** Abra o app no celular e mostre o catálogo já com serviços típicos da loja dele (a demonstração vem com dados de autopeças/oficina: troca de óleo, bateria, amortecedor, alinhamento...). Diga: *"Aqui eu cadastro seus produtos e serviços uma vez só, com seus preços."*
2. **(40 seg)** Na aba **Novo Orçamento**, digite o nome dele, adicione 2 ou 3 itens mudando a quantidade, coloque um desconto de 5% e mostre o **total calculando sozinho** e a validade automática.
3. **(30 seg)** Aperte **Enviar no WhatsApp**, coloque o número dele e mostre a mensagem chegando no celular dele, formatada e profissional.
4. **(30 seg)** Abra a aba **Histórico** e mostre: *"Tudo que você envia fica registrado. Você marca quem aprovou e vê na hora quanto já aprovou no mês — pra nunca mais esquecer de cobrar retorno de um orçamento."*
5. Mostre a aba **Clientes**: *"Seus clientes ficam na agenda do app. No próximo orçamento você busca pelo nome e o WhatsApp preenche sozinho — e todo cliente novo que recebe orçamento entra na agenda automaticamente, sem duplicar."*
6. Feche com as **Configurações**: o nome e o telefone da empresa dele aparecem na mensagem e no orçamento impresso/PDF.

## Funcionalidades

- **Catálogo de produtos/serviços** — cadastrar, editar e excluir (nome e preço), com dados de demonstração realistas de autopeças/oficina já carregados.
- **Agenda de clientes** — aba **Clientes** com cadastro completo (nome, WhatsApp/telefone e observação — veículo, empresa, preferência), busca, edição e exclusão, tudo salvo no aparelho. No **Novo Orçamento**, o campo de busca da agenda tem autocomplete: selecionou o cliente, **nome e WhatsApp preenchem sozinhos**. Tem ainda o botão **"+ Novo cliente"** para cadastrar sem sair da tela do orçamento.
- **Cliente salvo automaticamente** — ao enviar um orçamento no WhatsApp, o cliente entra na agenda se ainda não estiver lá. A comparação é pelo **telefone**, então reenviar ou atender de novo **nunca duplica**.
- **Montagem de orçamento** — nome e WhatsApp do cliente, itens do catálogo ou **item avulso**, quantidade ajustável (+/−), desconto em **% ou R$**, validade em dias e observações; **total calculado automaticamente**.
- **Enviar no WhatsApp** — gera a mensagem formatada e abre o `wa.me` com o texto pronto (vai direto para o número do cliente, se informado). Botão **Copiar texto** como alternativa.
- **Imprimir / gerar PDF** — abre uma janela de impressão com layout limpo do orçamento (empresa, cliente, itens, total, validade e observações); basta escolher "Salvar como PDF" na impressão.
- **Histórico de orçamentos** — tudo que foi enviado fica salvo, com **status pendente / aprovado / recusado** (um toque para mudar), botão de reenviar no WhatsApp, exclusão e o **resumo do mês: total aprovado em R$, quantidade de aprovados e pendentes aguardando retorno**.
- **Configurações** — nome da empresa, telefone/WhatsApp da empresa e validade padrão dos orçamentos; aparecem no topo do app, na mensagem e no impresso.
- **Tudo salvo em localStorage** — catálogo, agenda de clientes, histórico e configurações persistem ao fechar e reabrir, e o app funciona offline.
- **Responsivo para celular** — pensado para uso no balcão, com botões grandes e o botão de WhatsApp em destaque.

## Contatos do celular: as duas vias (e a limitação honesta)

Oficinas e lojas vivem dos contatos que já estão no celular do vendedor. Existem **duas formas** de trazê-los para a agenda do app — e uma limitação que vale para qualquer site:

> **Por privacidade, nenhum site consegue ler a agenda inteira do celular sozinho.** Nem este app, nem nenhum outro no navegador. O que dá para fazer é o usuário **escolher** o contato ou **exportar** o arquivo — as duas vias abaixo. (Num aplicativo nativo futuro, instalado da loja, essa integração poderia ser direta, com a permissão do usuário.)

### Via 1 — Selecionar dos contatos do celular (Android + Chrome)
Botão **"📇 Selecionar dos contatos do celular"** (nas abas Novo Orçamento e Clientes). Ele usa a **Contact Picker API** do navegador: abre a tela nativa de contatos do Android, o usuário toca em **um** contato e o nome/telefone voltam para o app — preenchendo o orçamento e salvando na agenda. Em aparelhos/navegadores sem essa API (iPhone/Safari, computador), o botão **não dá erro seco**: mostra um aviso amigável explicando a situação e apontando para a Via 2.

### Via 2 — Importar arquivo de contatos (.vcf ou .csv)
Na aba **Clientes**, botão **"📥 Importar arquivo"**:
- **.vcf (vCard)** — é o formato que **Android e iPhone exportam** do app Contatos (exportar/compartilhar contatos gera um arquivo `.vcf`). O app lê nome e telefone de cada contato.
- **.csv simples** — planilha com colunas de nome e telefone (com ou sem cabeçalho; separador `;` ou `,`).

Contatos **sem telefone são ignorados** e quem já está na agenda (mesmo telefone) **não é duplicado**. Ao final, o app mostra o resumo: quantos entraram, quantos já existiam e quantos foram ignorados.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura do app (5 abas: Novo Orçamento, Clientes, Produtos/Serviços, Histórico, Configurações) |
| `style.css` | Visual mobile-first, tema verde (WhatsApp) |
| `app.js` | Toda a lógica: catálogo, agenda de clientes, contatos do celular, cálculo, WhatsApp, impressão, histórico e configurações |
| `README.md` | Este arquivo |

## Para vender

- **Preço sugerido de implantação:** R$ 900 a R$ 1.500 (50% de entrada no Pix), incluindo cadastrar os produtos reais do cliente e treinar a equipe em 30 minutos.
- **Mensalidade de suporte:** R$ 497 a R$ 997/mês (ajustes de preços, novos itens, suporte no WhatsApp).
- **Argumento central:** "Se você perde 1 venda por semana por demora no orçamento, o app se paga no primeiro mês."
