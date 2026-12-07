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
5. Feche com as **Configurações**: o nome e o telefone da empresa dele aparecem na mensagem e no orçamento impresso/PDF.

## Funcionalidades

- **Catálogo de produtos/serviços** — cadastrar, editar e excluir (nome e preço), com dados de demonstração realistas de autopeças/oficina já carregados.
- **Montagem de orçamento** — nome e WhatsApp do cliente, itens do catálogo ou **item avulso**, quantidade ajustável (+/−), desconto em **% ou R$**, validade em dias e observações; **total calculado automaticamente**.
- **Enviar no WhatsApp** — gera a mensagem formatada e abre o `wa.me` com o texto pronto (vai direto para o número do cliente, se informado). Botão **Copiar texto** como alternativa.
- **Imprimir / gerar PDF** — abre uma janela de impressão com layout limpo do orçamento (empresa, cliente, itens, total, validade e observações); basta escolher "Salvar como PDF" na impressão.
- **Histórico de orçamentos** — tudo que foi enviado fica salvo, com **status pendente / aprovado / recusado** (um toque para mudar), botão de reenviar no WhatsApp, exclusão e o **resumo do mês: total aprovado em R$, quantidade de aprovados e pendentes aguardando retorno**.
- **Configurações** — nome da empresa, telefone/WhatsApp da empresa e validade padrão dos orçamentos; aparecem no topo do app, na mensagem e no impresso.
- **Tudo salvo em localStorage** — catálogo, histórico e configurações persistem ao fechar e reabrir, e o app funciona offline.
- **Responsivo para celular** — pensado para uso no balcão, com botões grandes e o botão de WhatsApp em destaque.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura do app (4 abas: Novo Orçamento, Produtos/Serviços, Histórico, Configurações) |
| `style.css` | Visual mobile-first, tema verde (WhatsApp) |
| `app.js` | Toda a lógica: catálogo, cálculo, WhatsApp, impressão, histórico e configurações |
| `README.md` | Este arquivo |

## Para vender

- **Preço sugerido de implantação:** R$ 900 a R$ 1.500 (50% de entrada no Pix), incluindo cadastrar os produtos reais do cliente e treinar a equipe em 30 minutos.
- **Mensalidade de suporte:** R$ 497 a R$ 997/mês (ajustes de preços, novos itens, suporte no WhatsApp).
- **Argumento central:** "Se você perde 1 venda por semana por demora no orçamento, o app se paga no primeiro mês."
