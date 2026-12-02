/* =========================================================================
   LAHUD — integração InfinitePay (Checkout Integrado), lado do servidor.
   Roda nas Cloudflare Pages Functions (pasta /functions). O servidor lê o MESMO
   catálogo do site (assets/js/produtos.js) e recalcula os preços: o navegador
   só diz QUAIS peças estão na sacola, nunca quanto custam.

   Configuração (painel da Cloudflare > Pages > Settings > Variables and Secrets):
     INFINITEPAY_KEY     chave "inchk_..." criada no app InfinitePay (tipo Secret)
     INFINITEPAY_HANDLE  InfiniteTag sem "$" (opcional: também pode ficar em config.js)
     PEDIDOS             (opcional) KV namespace para guardar os pedidos
   Documentação: https://www.infinitepay.io/checkout-documentacao
   ========================================================================= */
import "./janela.js";
import "../assets/js/config.js";
import "../assets/js/produtos.js";

export const LOJA = globalThis.LOJA;
export const PRODUTOS = globalThis.PRODUTOS;
export const API = "https://api.checkout.infinitepay.io";

const porId = id => PRODUTOS.find(p => p.id === id);

// Mesma regra do app.js: "id" (peça única) ou "id|acabamento|tamanho|aro" (Maria & Luzia)
export function itemDaChave(k) {
  if (typeof k !== "string" || k.length > 200) return null;
  const [id, acab, tam, aro] = k.split("|");
  const p = porId(id);
  if (!p) return null;
  if (!p.precos) return { k, p, preco: p.preco, desc: p.detalhes[0] };
  const preco = (p.precos[acab] || {})[tam || ""];
  if (preco == null) return null;
  if (aro && !/^\d{1,2}$/.test(aro)) return null;
  const desc = ["Ouro 18k", acab, tam && !p.aro ? "tamanho " + tam : "", aro ? "aro " + aro : ""].filter(Boolean).join(" · ");
  return { k, p, preco, desc };
}

export const centavos = v => Math.round(v * 100);

export function credenciais(env) {
  const pg = LOJA.pagamento || {};
  const handle = String(env.INFINITEPAY_HANDLE || pg.infiniteTag || "").trim().replace(/^\$/, "");
  const chave = String(env.INFINITEPAY_KEY || "").trim();
  return { handle, chave };
}

export async function infinitepay(env, caminho, corpo) {
  const { handle, chave } = credenciais(env);
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (chave) headers["X-Api-Key"] = chave;
  if (handle && !corpo.handle) corpo = { handle, ...corpo };
  const r = await fetch(API + caminho, { method: "POST", headers, body: JSON.stringify(corpo) });
  const dados = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, dados };
}

// Confirma um pagamento direto na InfinitePay (o webhook não é assinado, então sempre conferimos).
export async function conferirPagamento(env, { pedido, transacao, slug }) {
  const { dados } = await infinitepay(env, "/payment_check", { order_nsu: pedido, transaction_nsu: transacao, slug });
  return {
    pago: dados.success === true && dados.paid === true,
    valor: dados.amount, valorPago: dados.paid_amount,
    parcelas: dados.installments, metodo: dados.capture_method
  };
}

export const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

export async function guardarPedido(env, pedido, dados) {
  if (!env.PEDIDOS) return;
  const antes = JSON.parse((await env.PEDIDOS.get(pedido)) || "{}");
  await env.PEDIDOS.put(pedido, JSON.stringify({ ...antes, ...dados, atualizadoEm: new Date().toISOString() }), { expirationTtl: 60 * 60 * 24 * 365 });
}
