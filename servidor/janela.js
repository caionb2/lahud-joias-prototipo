// Os arquivos do catálogo (config.js e produtos.js) foram escritos para o navegador
// e gravam em "window". No servidor da Cloudflare não existe window: este atalho resolve.
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
