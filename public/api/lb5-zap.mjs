// /os-5-erros-do-confinamento/zap (rewrite em public/vercel.json). Função da Vercel: o projeto publica public/ como site
// estático, então as rotas do src/app (Next) não vão ao ar.
// Leva o comprador do curso semanal "Os 5 erros do confinamento" ao grupo de WhatsApp da turma da semana.
// O link vem do n8n: o workflow da Bússola cria um grupo novo toda segunda às 19h e grava na Data Table
// lb_5_erros_grupos_semanais; o webhook devolve a linha ativa mais recente como {"link": "...", "semana": "AAAA-MM-DD"}.
// ?formato=json devolve só {link, semana} (a página do grupo usa para mostrar de qual turma é).

const WEBHOOK = process.env.LB5_GRUPO_WEBHOOK || "https://webhook.trafegodeloja.com.br/webhook/lb-5-erros-grupo-atual"
// Link reserva: usado quando o n8n não responde, está desativado ou ainda não há grupo ativo. Variável na Vercel.
const RESERVA = process.env.LB5_GRUPO_RESERVA || ""

const LINK_OK = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+(?:\?[^\s"'<>]*)?$/
const SEMANA_OK = /^\d{4}-\d{2}-\d{2}$/

export async function grupoDaSemana(webhook = WEBHOOK) {
  try {
    const res = await fetch(webhook, { cache: "no-store", signal: AbortSignal.timeout(4000) })
    if (!res.ok) return { link: null, semana: null }
    const data = await res.json()
    const row = Array.isArray(data) ? data[0] : data
    const link = typeof row?.link === "string" && LINK_OK.test(row.link.trim()) ? row.link.trim() : null
    const semana = typeof row?.semana === "string" && SEMANA_OK.test(row.semana) ? row.semana : null
    return { link, semana }
  } catch {
    return { link: null, semana: null }
  }
}

const SEM_GRUPO = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Grupo da turma</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#09090b;color:#fafafa;font:16px/1.5 system-ui,sans-serif;padding:24px;text-align:center}main{max-width:420px}a{display:inline-block;margin-top:16px;background:#f59e0b;color:#09090b;font-weight:800;padding:14px 22px;border-radius:12px;text-decoration:none}</style></head>
<body><main><h1 style="font-size:22px">O grupo desta semana ainda está sendo aberto</h1><p>Tente de novo em alguns minutos.</p><a href="/os-5-erros-do-confinamento/zap">Tentar de novo</a></main></body></html>`

export async function GET(request) {
  const json = new URL(request.url).searchParams.get("formato") === "json"
  const { link, semana } = await grupoDaSemana()
  const destino = link ?? (LINK_OK.test(RESERVA) ? RESERVA : null)
  const headers = { "Cache-Control": "no-store" }

  if (json) return Response.json({ link: destino, semana: link ? semana : null }, { headers })
  if (destino) return new Response(null, { status: 307, headers: { ...headers, Location: destino } })
  return new Response(SEM_GRUPO, { status: 503, headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } })
}
