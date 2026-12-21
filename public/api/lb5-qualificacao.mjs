// /os-5-erros-do-confinamento/qualificacao (rewrite em public/vercel.json). Função da Vercel.
// Repassa a pesquisa de qualificação da página /os-5-erros-do-confinamento/grupo para o n8n
// (workflow da Bússola: upsert por event_id na Data Table lb_5_erros_qualificacao).
// Passa pelo servidor porque o webhook só libera CORS para mentoriaagrolb.com.br e o preview roda em *.vercel.app.

const WEBHOOK = process.env.LB5_QUALIFICACAO_WEBHOOK || "https://webhook.trafegodeloja.com.br/webhook/lb-5-erros-qualificacao"

const TEXTO = ["formName", "event_id", "nome", "whatsapp", "email", "grupo_semana", "utm_source", "utm_medium", "utm_campaign", "utm_content", "origem", "pagina", "enviado_em"]

export function limpa(body) {
  if (!body || body.formName !== "lb-5-erros" || typeof body.event_id !== "string" || !/^lb5e_[A-Za-z0-9_]{6,60}$/.test(body.event_id)) return null
  // Só os campos combinados, como texto curto; respostas viram um objeto de textos.
  const payload = {}
  for (const k of TEXTO) payload[k] = typeof body[k] === "string" ? body[k].slice(0, 200) : ""
  payload.etapa = Number.isInteger(body.etapa) ? body.etapa : 0
  payload.total_etapas = Number.isInteger(body.total_etapas) ? body.total_etapas : 0
  const respostas = {}
  if (body.respostas && typeof body.respostas === "object" && !Array.isArray(body.respostas)) {
    for (const [k, v] of Object.entries(body.respostas).slice(0, 20)) {
      if (/^[a-z_]{1,40}$/.test(k) && typeof v === "string") respostas[k] = v.slice(0, 200)
    }
  }
  payload.respostas = respostas
  return payload
}

export async function POST(request) {
  const raw = await request.text()
  if (raw.length > 8000) return Response.json({ ok: false }, { status: 413 })
  let body
  try {
    body = JSON.parse(raw)
  } catch {
    return Response.json({ ok: false }, { status: 400 })
  }
  const payload = limpa(body)
  if (!payload) return Response.json({ ok: false }, { status: 400 })

  try {
    const res = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    })
    return Response.json({ ok: res.ok }, { status: res.ok ? 200 : 502 })
  } catch {
    return Response.json({ ok: false }, { status: 502 })
  }
}
