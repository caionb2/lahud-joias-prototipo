// POST /api/webhook — a InfinitePay avisa aqui quando um pagamento é aprovado.
// O aviso não é assinado: por isso o pagamento é sempre conferido em /payment_check.
// Responde rápido com 200 (qualquer outro código faz a InfinitePay tentar de novo).
import { conferirPagamento, json, guardarPedido } from "../../servidor/infinitepay.js";

export async function onRequestPost({ request, env, waitUntil }) {
  let d;
  try { d = await request.json(); } catch { return json({ erro: "corpo inválido" }, 400); }
  if (!d.order_nsu || !d.transaction_nsu || !d.invoice_slug) return json({ erro: "campos faltando" }, 400);
  const tarefa = (async () => {
    const r = await conferirPagamento(env, { pedido: d.order_nsu, transacao: d.transaction_nsu, slug: d.invoice_slug });
    console.log("Webhook InfinitePay", d.order_nsu, r.pago ? "PAGO" : "não confirmado", r.metodo || "");
    if (r.pago) await guardarPedido(env, d.order_nsu, { status: "pago", pagamento: { ...r, transacao: d.transaction_nsu, slug: d.invoice_slug, recibo: d.receipt_url || "" } });
  })().catch(e => console.log("Webhook erro", e));
  waitUntil(tarefa);
  return json({ ok: true });
}
