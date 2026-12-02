// POST /api/checkout — cria o link de pagamento InfinitePay para a sacola.
// Corpo: { itens: ["id" | "id|acabamento|tamanho|aro"], cliente: { nome, telefone, email }, presente: { ativo, mensagem } }
// Resposta: { url, pedido }  (o site leva a cliente para url)
import { LOJA, itemDaChave, centavos, credenciais, infinitepay, json, guardarPedido } from "../../servidor/infinitepay.js";

const limpar = (s, n) => String(s || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, n);

export async function onRequestPost({ request, env }) {
  const pg = LOJA.pagamento || {};
  const { handle, chave } = credenciais(env);
  if (!pg.checkoutOnline || (!handle && !chave)) return json({ erro: "O pagamento online ainda não está ativo. Finalize pelo WhatsApp." }, 503);

  let dados;
  try { dados = await request.json(); } catch { return json({ erro: "Pedido inválido." }, 400); }
  const chaves = Array.isArray(dados.itens) ? [...new Set(dados.itens)].slice(0, 20) : [];
  const itens = chaves.map(itemDaChave);
  if (!itens.length || itens.some(it => !it)) return json({ erro: "Sua sacola mudou. Atualize a página e tente de novo." }, 400);
  const vendida = itens.find(it => it.p.vendida);
  if (vendida) return json({ erro: `${vendida.p.nome} já encontrou uma nova dona. Remova da sacola para continuar.` }, 409);

  const total = itens.reduce((s, it) => s + it.preco, 0);
  const FG = LOJA.freteGratisAcima || 0;
  const cobraFrete = FG && total < FG;
  if (cobraFrete && !pg.freteFixo) return json({ erro: "Para pedidos abaixo do frete grátis, o frete é combinado pelo WhatsApp.", whatsapp: true }, 422);

  const agora = new Date();
  const pedido = "LAHUD-" + agora.toISOString().slice(2, 10).replace(/-/g, "") + "-" + crypto.randomUUID().slice(0, 6).toUpperCase();
  const origem = new URL(request.url).origin;

  const items = itens.map(it => ({
    quantity: 1, price: centavos(it.preco),
    description: limpar(`${it.p.nome}${it.p.variante ? " · " + it.p.variante : ""} · ${it.desc}`, 120)
  }));
  if (cobraFrete) items.push({ quantity: 1, price: centavos(pg.freteFixo), description: "Frete Correios com seguro" });

  const c = dados.cliente || {};
  const fone = String(c.telefone || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  const customer = {};
  if (limpar(c.nome, 80)) customer.name = limpar(c.nome, 80);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email || "")) customer.email = limpar(c.email, 120);
  if (/^\d{10,11}$/.test(fone)) customer.phone_number = "+55" + fone;

  const corpo = {
    order_nsu: pedido,
    redirect_url: origem + "/",
    webhook_url: origem + "/api/webhook",
    items
  };
  if (Object.keys(customer).length) corpo.customer = customer;
  // Opções que só funcionam com a chave de API (X-Api-Key)
  if (chave) {
    corpo.options = {
      assured_installments: Math.min(12, LOJA.parcelas || 0), // parcelas sem juros para a cliente (a loja absorve a taxa)
      require_delivery_address: true,
      single_payment: true,                                    // o link só pode ser pago uma vez
      valid_until: new Date(agora.getTime() + 2 * 864e5).toISOString()
    };
    if (LOJA.descontoPix > 0) corpo.options.discounts = { pix: LOJA.descontoPix };
  }

  const r = await infinitepay(env, "/links", corpo);
  if (!r.ok || !r.dados.url) {
    console.log("InfinitePay /links falhou", r.status, JSON.stringify(r.dados).slice(0, 500));
    const naoAtivo = JSON.stringify(r.dados).includes("external_checkout_not_enabled");
    return json({ erro: naoAtivo ? "O checkout ainda não foi habilitado na conta InfinitePay." : "Não foi possível abrir o pagamento agora. Tente de novo ou finalize pelo WhatsApp." }, 502);
  }

  await guardarPedido(env, pedido, {
    status: "aguardando pagamento", criadoEm: agora.toISOString(),
    itens: items, total: total + (cobraFrete ? pg.freteFixo : 0),
    cliente: { nome: customer.name || "", email: customer.email || "", telefone: customer.phone_number || "" },
    presente: dados.presente && dados.presente.ativo ? limpar(dados.presente.mensagem, 200) || "sim" : "",
    link: r.dados.url
  }).catch(e => console.log("KV", e));

  return json({ url: r.dados.url, pedido });
}
