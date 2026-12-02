# Pagamento online: InfinitePay

O código já está pronto. Para ligar faltam 3 coisas: dados da Verônica, a hospedagem na Cloudflare e uma chave no `config.js`.

## Como funciona

1. A cliente monta a sacola e toca em **Pagar com cartão ou Pix**.
2. O site chama `/api/checkout`, que roda no servidor da Cloudflare. O servidor confere as peças no catálogo (`assets/js/produtos.js`) e recalcula os preços. O navegador nunca manda o preço, então ninguém consegue pagar menos.
3. O servidor cria o link na InfinitePay e a cliente paga lá:
   - cartão em até 10x sem juros ou Pix com 5% OFF;
   - ela informa o endereço de entrega na página da InfinitePay;
   - o link só pode ser pago uma vez e vale 2 dias.
4. Depois de pagar, a cliente volta ao site e cai na página **Pedido**. O site confirma o pagamento direto na InfinitePay (`/api/status`), limpa a sacola e mostra o botão para falar com a LAHUD no WhatsApp, com o resumo do pedido e a mensagem de presente.
5. A InfinitePay também avisa o servidor (`/api/webhook`). O servidor sempre confere o aviso antes de aceitar, porque ele não é assinado.
6. A Verônica vê a venda no app da InfinitePay, com o número do pedido (`LAHUD-AAMMDD-XXXXXX`), as peças, o nome, o WhatsApp e o endereço da cliente.

Enquanto `checkoutOnline` estiver `false`, o site continua igual ao de hoje e o pedido vai só pelo WhatsApp.

## O que a Verônica precisa fazer (no app InfinitePay)

1. Abrir **Vendas > Checkout > Configurações** e tocar em **Habilitar Checkout Integrado**. Pelo computador, o caminho é app.infinitepay.io, em Checkout > Configurações.
2. Na mesma tela, criar uma **chave de API**. Ela começa com `inchk_` e aparece só uma vez: copiar e passar direto para quem vai configurar a Cloudflare.
3. Passar a **InfiniteTag** dela, que é o `$nome` da conta.
4. Decidir se aceita pagar a taxa do parcelamento em até 10x. O site promete "10x sem juros", então a LAHUD absorve a taxa da maquininha (`assured_installments: 10`).
5. Decidir o frete abaixo de R$ 2.000: um valor fixo (`freteFixo`) ou combinar pelo WhatsApp.

## O que o Caio precisa fazer (uma vez, uns 20 minutos)

O GitHub Pages só serve arquivos e não roda servidor. As funções em `/functions` rodam na **Cloudflare Pages**, que é grátis.

1. Criar uma conta em dash.cloudflare.com.
2. Ir em **Workers & Pages > Create > Pages > Connect to Git** e escolher o repositório `lahud-joias-prototipo`.
   - Framework: *None*. Build command: vazio. Output directory: `/`.
3. Em **Settings > Variables and Secrets**, criar `INFINITEPAY_KEY` do tipo **Secret**, com a chave `inchk_...`.
4. Opcional: em **Workers & Pages > KV**, criar um namespace `lahud-pedidos` e ligá-lo ao projeto em **Settings > Bindings** com o nome `PEDIDOS`. Assim cada pedido também fica guardado com status, itens, cliente e mensagem de presente.
5. No `assets/js/config.js`, preencher:
   ```js
   pagamento: {
     checkoutOnline: true,
     infiniteTag: "tag-da-lahud",   // sem o $
     freteFixo: 0
   }
   ```
6. Fazer commit e push. A Cloudflare publica sozinha em `lahud-joias-prototipo.pages.dev`.
7. Depois, ligar o domínio da Hostinger em **Custom domains**.

## Teste antes de divulgar

A InfinitePay não tem ambiente de teste: qualquer link é real. Para testar:

1. Colocar temporariamente uma peça de **R$ 1,00** em `produtos.js`, ou usar o próprio `freteFixo`.
2. Pagar com Pix.
3. Conferir se voltou para a página "Obrigada pela confiança".
4. Estornar o valor pelo app.
5. Tirar a peça de teste.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `functions/api/checkout.js` | Cria o link de pagamento a partir da sacola |
| `functions/api/status.js` | Confirma o pagamento quando a cliente volta ao site |
| `functions/api/webhook.js` | Recebe o aviso da InfinitePay e confirma |
| `servidor/infinitepay.js` | Leitura do catálogo, chamada à API e gravação no KV |
| `assets/js/config.js` | Liga e desliga o pagamento, InfiniteTag e frete fixo |

## Limites conhecidos

- **Peça única vendida duas vezes:** se duas clientes pagarem a mesma peça Old But Gold ao mesmo tempo, as duas compras passam. É raro. Depois de vender, marcar `vendida: true` em `produtos.js`; o servidor já recusa peças marcadas.
- **Estorno e cancelamento** são feitos pelo app da InfinitePay, não pela API.
- **Nota fiscal e etiqueta** continuam fora do site. O plano está em "Nota fiscal e Correios" no documento de demandas.

Documentação oficial: https://www.infinitepay.io/checkout-documentacao
