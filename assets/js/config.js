/* =========================================================================
   LAHUD — CONFIGURAÇÃO DA LOJA
   Tudo que é "dado da marca" fica aqui. Edite este arquivo, não o app.js.
   ========================================================================= */
window.LOJA = {
  nome: "LAHUD",
  slogan: "Joias que contam histórias",
  descricao: "Joias em ouro 18k, produzidas em pequenas séries, com design autoral.",

  // WhatsApp de vendas (só dígitos, com 55 + DDD). Número divulgado nos posts do Instagram.
  whatsapp: "5511918402288",
  whatsappTexto: "(11) 91840-2288",

  instagram: "https://www.instagram.com/lahudjoias/",
  instagramUser: "@lahudjoias",
  designer: "Verônica",

  // Condições comerciais exibidas no site (confirme antes de publicar)
  parcelas: 10,             // "10x sem juros no cartão" (destaque Facilidades)
  descontoPix: 5,           // "5% OFF Pix e transferência" (destaque Facilidades)
  freteGratisAcima: 2000,   // frete grátis a partir deste valor (R$). 0 = frete sempre grátis. Valor sugerido pela Verônica: confirmar.

  // Pagamento online (InfinitePay Checkout Integrado). Passo a passo em docs/INFINITEPAY.md.
  // Só funciona com o site hospedado na Cloudflare Pages (pasta /functions). No GitHub Pages fica desligado.
  pagamento: {
    checkoutOnline: false,  // true = mostra "Pagar com cartão ou Pix" na sacola
    infiniteTag: "",        // InfiniteTag da LAHUD, sem o "$" (não é segredo; a chave de API fica só na Cloudflare)
    freteFixo: 0            // frete cobrado no checkout abaixo do frete grátis (R$). 0 = abaixo do limite, combina pelo WhatsApp
  },

  // Faixa de anúncio no topo. Deixe "" para esconder.
  anuncio: "Best & Black November: joias em ouro 18k com até 15% OFF. Clientes VIP ganham mais 5%.",

  // Aviso de versão de demonstração (deixe "" para esconder)
  avisoDemo: "Protótipo para apresentação. Disponibilidade e valores devem ser confirmados pelo WhatsApp."
};
