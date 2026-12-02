// POST /api/status — confirma na InfinitePay se o pedido foi pago (usado na volta do checkout).
// Corpo: { pedido, transacao, slug }  (vêm na URL de retorno: order_nsu, transaction_nsu, slug)
import { conferirPagamento, json, guardarPedido } from "../../servidor/infinitepay.js";

const valido = s => typeof s === "string" && /^[\w.-]{1,100}$/.test(s);

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return json({ erro: "Pedido inválido." }, 400); }
  if (!valido(d.pedido) || !valido(d.transacao) || !valido(d.slug)) return json({ erro: "Dados do pagamento incompletos." }, 400);
  const r = await conferirPagamento(env, d);
  if (r.pago) await guardarPedido(env, d.pedido, { status: "pago", pagamento: { ...r, transacao: d.transacao, slug: d.slug } }).catch(() => {});
  return json(r);
}
