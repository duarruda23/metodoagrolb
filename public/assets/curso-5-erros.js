/* Curso semanal "Os 5 erros do confinamento" (R$ 7): configuração e utilitários das páginas
   /os-5-erros-do-confinamento (vendas) e /os-5-erros-do-confinamento/grupo (obrigado). */
(function () {
  'use strict';

  var CFG = {
    // ÚNICO lugar do link do checkout da Hotmart. Vazio = os botões avisam "checkout em configuração" e não levam a lugar nenhum.
    // Produto Hotmart 9366622 "Os 5 erros do confinamento: aula ao vivo", R$ 7 à vista (oferta e2334loq).
    CHECKOUT_URL: 'https://pay.hotmart.com/Y109112810U',
    PIXEL_ID: '974661415006489',
    CONTENT_NAME: 'Curso semanal 5 erros do confinamento',
    PRECO: 7,
    // Redireciona para o grupo da turma da semana (rota do Next que consulta o n8n).
    ZAP: '/os-5-erros-do-confinamento/zap',
    // Pesquisa de qualificação: rota do site que repassa ao n8n (Data Table lb_5_erros_qualificacao). Uma chamada por pergunta respondida.
    QUALIFICACAO_WEBHOOK: '/os-5-erros-do-confinamento/qualificacao'
  };

  var KEY = 'lb_curso_5_erros';
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function save(patch) {
    var d = load();
    for (var k in patch) d[k] = patch[k];
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    return d;
  }

  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  // Guarda as UTMs da primeira página que tiver; a página do grupo lê daqui (a Hotmart não repassa).
  function utms() {
    var q = new URLSearchParams(location.search), novas = {}, tem = false;
    UTM_KEYS.forEach(function (k) { if (q.get(k)) { novas[k] = q.get(k).slice(0, 150); tem = true; } });
    if (tem) save({ utms: novas });
    return tem ? novas : (load().utms || {});
  }

  function eventId() {
    var d = load();
    if (d.event_id) return d.event_id;
    var r = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint32Array(2)) : [Math.random() * 4e9, Math.random() * 4e9];
    var id = 'lb5e_' + Date.now() + '_' + (r[0] >>> 0).toString(36) + (r[1] >>> 0).toString(36);
    save({ event_id: id });
    return id;
  }

  function track(nome, dados, custom) {
    if (typeof window.fbq !== 'function') return;
    try { window.fbq(custom ? 'trackCustom' : 'track', nome, dados || {}); } catch (e) {}
  }
  function gaEvent(nome, dados) {
    if (typeof window.gtag !== 'function') return;
    try { window.gtag('event', nome, dados || {}); } catch (e) {}
  }

  // Link do checkout com as UTMs (a Hotmart guarda src/sck e as utm_* no relatório de vendas).
  function checkoutUrl() {
    if (!CFG.CHECKOUT_URL) return '';
    var u;
    try { u = new URL(CFG.CHECKOUT_URL); } catch (e) { return ''; }
    var t = utms();
    UTM_KEYS.forEach(function (k) { if (t[k] && !u.searchParams.has(k)) u.searchParams.set(k, t[k]); });
    if (t.utm_source && !u.searchParams.has('src')) u.searchParams.set('src', t.utm_source);
    return u.toString();
  }

  window.LB5 = { CFG: CFG, load: load, save: save, utms: utms, eventId: eventId, track: track, gaEvent: gaEvent, checkoutUrl: checkoutUrl };
})();
