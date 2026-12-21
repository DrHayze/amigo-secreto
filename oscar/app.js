/* Oscar da Família 2026: indicações da Academia e votação da família.
   A fase vem de dados.js (OSCAR.fase). As respostas são cifradas com a chave pública
   do Claude e guardadas no Firestore do site do amigo secreto, em documentos próprios
   do Oscar (ids começando com "oscar26"); só a contagem, com a chave privada, lê. */
(() => {
"use strict";
// celulares antigos (iOS < 14, Chrome < 86) não têm replaceChildren: sem isto a página fica em branco
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...nos) { while (this.lastChild) this.removeChild(this.lastChild); this.append(...nos); };
const OSCAR = window.OSCAR;
const params = new URLSearchParams(location.search);
const PREVIA = params.get("previa") === "votacao";          // mostra a votação com nomes de exemplo, sem guardar nada
const TESTE = params.get("teste") === "1";                  // grava em documentos de teste, fora da contagem real
const FASE = PREVIA ? "votacao" : OSCAR.fase;
const CODIGO = (params.get("a") || "").trim().toLowerCase();

/* ---------- nuvem ---------- */
const FB = { apiKey: "AIzaSyAbsbYtIctQv0Phy0EX5CMz5HAqDNWhc3E", projectId: "amigo-secreto-6c3a4" };
const CLAUDE_PUB = {"kty":"RSA","n":"ojRAzVv40jQDdrKjsalYFCNt7_ipfCTeUO_zeuhGWkc7_IUPKJtKnOTSqT8m7FDOGd49vnHICNX0nau6zXlc9M8SF2P7pOojk94Ic_yVA_UvKTgaxAHiVohOANqnhVth_IcVsX9RrEUakkW9jCgFCILygzbvjHV_lA5l1lrx2qCXKxnS5J0gtjMM8CGfUm4keJUjyhFZmEsH2reFuPWyMyZW8qp07iFAEkGe0f8RN0W8Yf1fSb7rjIacqg4p5Z4ubryv7pNtEYKt3Zryx6ikumvpmrwvZZet1cPMswXrPuT8mPZTVAatTYgpG67D2urR50EeC-_1IWLENDgFH6sb0Q","e":"AQAB","alg":"RSA-OAEP-256"};
// Chave só do painel do Eduardo (painel.html): cada envio também é cifrado para ela.
const PAINEL_PUB = {"kty":"RSA","n":"3NnMJWRs3NOs0M-T7-UpSQngjtH7IL5gEDxQB_oZNIOPtyRTzbAJDgKkPutrxEvt5AHZWKMZpBoqM-kaA3n4EDIdJa2JedRqseHLWqYDtItY_VLQxycelMcZ80wI4JMx7Nt7i07a9_HF0nQpXFEJHty1UlNImNjJVVqYnmgC88uq7-vL1U2rq3gpa4dZEPtTGmQdcxfHh1TI_TzNdWovmvDqO-qqSKGkL8N_qCZtXdzrTeinyBoC2Kt51ZWwjG_nhzB9a2OOERdSh9XXke_R9FM0WyJULPu5ARBmj_SN1VgTnMBvUjyFFcUbwxIXMglV2FWFk2IsfW1zuE05Lt89xw","e":"AQAB","alg":"RSA-OAEP-256"};
const DOC_BASE = window.OSCAR_DOC_BASE ||
  "https://firestore.googleapis.com/v1/projects/" + FB.projectId + "/databases/(default)/documents/c/";
const docUrl = (id, extra) => DOC_BASE + id + "?key=" + encodeURIComponent(FB.apiKey) + (extra || "");
const RODADA = OSCAR.rodadaTeste > 1 ? "r" + OSCAR.rodadaTeste : "";     // zerar os testes = subir rodadaTeste no dados.js
const PREFIXO = TESTE ? "oscar26teste" + RODADA : "oscar26";

async function pedir(url, opt) {
  for (let i = 0; i < 3; i++) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 12000);
    try {
      const r = await fetch(url, Object.assign({}, opt, { signal: ac.signal, cache: "no-store" })); clearTimeout(tm);
      if (r.status >= 500 || r.status === 429) throw new Error("HTTP " + r.status);
      return r;
    } catch (e) { clearTimeout(tm); if (i === 2) throw e; await new Promise(res => setTimeout(res, 700 * (i + 1))); }
  }
}
async function existe(id) { const r = await pedir(docUrl(id)); if (r.status === 404) return false; if (!r.ok) throw new Error("HTTP " + r.status); return true; }
// ficha que vale: existe e foi enviada depois do recomeço (OSCAR.valeDesde); as anteriores foram zeradas
const VALE_DESDE = Date.parse(OSCAR.valeDesde || "") || 0;
async function enviouValendo(id) {
  const r = await pedir(docUrl(id)); if (r.status === 404) return false; if (!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json(); return +((j.fields && j.fields.t && j.fields.t.integerValue) || 0) >= VALE_DESDE;
}
// soNovo: só cria (falha com "ocupado" se o documento já existe)
async function gravar(id, x, soNovo) {
  const r = await pedir(docUrl(id, soNovo ? "&currentDocument.exists=false" : ""), {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { x: { stringValue: x }, t: { integerValue: String(Date.now()) } } }) });
  if (soNovo && (r.status === 400 || r.status === 409)) return "ocupado";
  if (!r.ok) throw new Error("HTTP " + r.status);
  return "ok";
}
const b64 = u8 => { let s = ""; u8.forEach(c => s += String.fromCharCode(c)); return btoa(s); };
async function cifrar(obj) {
  const chave = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey("raw", chave, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(obj))));
  // o2: a mesma chave de conteúdo vai cifrada duas vezes, para o Claude (contagem) e para o painel do Eduardo
  const embrulha = async jwk => {
    const pk = await crypto.subtle.importKey("jwk", Object.assign({}, jwk, { ext: true }), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
    return b64(new Uint8Array(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pk, chave)));
  };
  return "o2." + (await embrulha(CLAUDE_PUB)) + "." + (await embrulha(PAINEL_PUB)) + "." + b64(iv) + "." + b64(ct);
}
async function hashHex(s) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return Array.from(h, b => b.toString(16).padStart(2, "0")).join("");
}
const idIndicacao = async nome => PREFIXO + "ind" + (await hashHex("oscar26|ind|" + nome)).slice(0, 30);
async function nomeDoLink() {
  if (!CODIGO) return "";
  return (OSCAR.links || {})[(await hashHex("oscar26|link|" + CODIGO)).slice(0, 24)] || "";
}
const idVoto = n => PREFIXO + (TESTE ? "-tvoto-" : "-votacao-") + "vaga-" + String(n).padStart(4, "0"); // 24+ letras (regra do banco)

/* ---------- tela ---------- */
const app = document.getElementById("app"), prog = document.getElementById("prog"), stepLabel = document.getElementById("stepLabel");
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach(c => c != null && n.append(c));
  return n;
};
const clean = s => String(s || "").replace(/\s+/g, " ").trim();
const topo = () => window.scrollTo({ top: 0, behavior: "smooth" });
const ESTATUETA = document.querySelector(".hero .statue").outerHTML.replace(/id="gh"/, 'id="gf"').replace(/url\(#gh\)/, "url(#gf)");
const estatueta = () => { const d = document.createElement("div"); d.innerHTML = ESTATUETA; return d.firstChild; };
function progresso(step, total) {
  const show = step >= 1 && step <= total;
  prog.classList.toggle("hidden", !show); stepLabel.classList.toggle("hidden", !show);
  if (!show) return;
  prog.replaceChildren(...Array.from({ length: total }, (_, i) => el("li", { class: i + 1 < step ? "feito" : (i + 1 === step ? "atual" : "") })));
  stepLabel.textContent = "Etapa " + step + " de " + total;
}
const acoes = (voltar, avancar) => el("div", { class: "acoes" },
  el("button", { class: "link", type: "button", onclick: voltar, text: "Voltar" }), avancar);
const lista = itens => el("ul", { class: "losango" }, itens.map(t => el("li", { text: t })));
// selo de sigilo (cadeado art déco + título + texto)
const CADEADO = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M6 12V8a6 6 0 0 1 12 0v4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="2.5" y="12" width="19" height="14" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 16.5l2.2 2.2-2.2 2.2-2.2-2.2z" fill="currentColor"/></svg>';
const sigilo = (titulo, texto, mini) => { const i = el("span", { class: "sigilo-icone" }); i.innerHTML = CADEADO;
  return el("div", { class: "sigilo" + (mini ? " mini" : ""), role: "note" }, i, el("div", {}, el("strong", { text: titulo }), texto ? el("p", { text: texto }) : null)); };
const BLOCOS = OSCAR.blocos;

/* ---------- quem pode ser indicado (listas de nomes por turma) ---------- */
const TURMAS = OSCAR.turmas || {};
const podem = (b, c) => c.podem || b.podem || [];
// nomes das turmas pedidas; um nome que se repete em turmas diferentes ganha a turma entre parênteses
const nomesDe = ts => {
  const todos = ts.flatMap(t => ((TURMAS[t] && TURMAS[t].nomes) || []).map(n => ({ n: clean(n), t }))).filter(x => x.n);
  const turmasDo = {}; todos.forEach(x => { const k = x.n.toLowerCase(); (turmasDo[k] = turmasDo[k] || new Set()).add(x.t); });
  return [...new Set(todos.map(x => turmasDo[x.n.toLowerCase()].size > 1 ? x.n + " (" + (((TURMAS[x.t] || {}).rotulo || {})[x.n] || (TURMAS[x.t] || {}).um || x.t) + ")" : x.n))]
    .sort((x, y) => x.localeCompare(y, "pt-BR"));
};
const TEM_LISTA = Object.values(TURMAS).some(t => (t.nomes || []).some(n => clean(n)));
const juntar = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " e " + xs[xs.length - 1];
// quantos nomes cada acadêmico escolhe por categoria e quantos viram finalistas
const maxDe = c => c.escolhas || OSCAR.escolhas || 1;
const finalistasDe = c => c.finalistas || OSCAR.finalistas || 3;
// resposta de uma categoria como lista (fichas antigas guardavam um texto só)
const valores = v => (Array.isArray(v) ? v : [v]).map(clean).filter(Boolean);
const comPrato = (c, extra, n) => c.prato && clean((extra || {})[n]) ? n + " (" + clean(extra[n]) + ")" : n;
const PRAZO = OSCAR.prazo ? new Date(OSCAR.prazo) : null;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
function dataDoPrazo(d) {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = t => (p.find(x => x.type === t) || {}).value || "";
  return g("weekday").replace("-feira", "") + ", " + g("day") + " de " + MESES[+g("month") - 1] + ", às " + g("hour") + "h" + (g("minute") === "00" ? "" : g("minute"));
}
// cronômetro até o prazo (fica entre o cabeçalho e as etapas)
function cronometro(titulo, aoAcabar) {
  if (!PRAZO) return;
  const caixa = n => el("span", { class: "crono-caixa" }, el("b"), el("small", { text: n }));
  const caixas = ["dias", "horas", "min", "seg"].map(caixa);
  const box = el("div", { class: "cronometro", role: "timer", "aria-live": "off" },
    el("p", { class: "crono-titulo", text: titulo + " até " + dataDoPrazo(PRAZO) }), el("div", { class: "crono-caixas" }, caixas));
  prog.parentNode.insertBefore(box, prog);
  const tic = () => {
    let r = Math.max(0, PRAZO - Date.now());
    if (r === 0) { clearInterval(iv); box.remove(); if (aoAcabar) aoAcabar(); return; }
    r = Math.floor(r / 1000);
    [Math.floor(r / 86400), Math.floor(r / 3600) % 24, Math.floor(r / 60) % 60, r % 60]
      .forEach((v, i) => caixas[i].firstChild.textContent = String(v).padStart(2, "0"));
  };
  const iv = setInterval(tic, 1000); tic();
}

const botaoLista = (texto, classe) => TEM_LISTA ? el("button", { class: "link ouro ver-lista" + (classe ? " " + classe : ""), type: "button", onclick: abrirLista, text: texto }) : null;
function abrirLista() {
  const todas = Object.keys(TURMAS).filter(t => nomesDe([t]).length);
  const secao = b => {
    const grupos = [];
    b.cats.forEach(c => { const ts = podem(b, c), k = ts.join(","); let g = grupos.find(x => x.k === k); if (!g) grupos.push(g = { k, ts, cats: [] }); g.cats.push(c.titulo); });
    return el("section", { class: "lista-bloco" }, el("h3", { text: b.titulo }), grupos.map(g => {
      const nomes = nomesDe(g.ts), faltam = todas.filter(t => !g.ts.includes(t));
      const todos = todas.length > 2 && faltam.length <= 1 && g.ts.length > 2;
      const menos = faltam.map(t => TURMAS[t].menos || TURMAS[t].titulo.toLowerCase());
      return el("div", { class: "lista-grupo" }, el("p", { class: "lista-cats", text: juntar(g.cats) }),
        todos ? el("p", { class: "lista-todos", text: "Todo mundo das listas acima" + (menos.length ? ", menos " + juntar(menos) : "") + "." })
          : nomes.length ? el("ul", { class: "lista-n" }, nomes.map(n => el("li", { text: n })))
          : el("p", { class: "nota", text: "Lista ainda não definida." }));
    }));
  };
  const d = el("dialog", { class: "lista-nomes", "aria-label": "Quem pode ser indicado" },
    el("div", { class: "lista-topo" }, el("h2", { text: "Quem pode ser indicado" }),
      el("button", { class: "link", type: "button", text: "Fechar", onclick: () => d.close() })),
    el("p", { class: "nota", text: "O vô e a vó concorrem só nas categorias em que aparecem. Nas outras, ficam fora de concurso." }),
    BLOCOS.map(secao),
    el("div", { class: "acoes so" }, el("button", { class: "btn", type: "button", text: "Voltar às indicações", onclick: () => d.close() })));
  d.addEventListener("close", () => d.remove());
  document.body.append(d);
  if (d.showModal) d.showModal(); else d.setAttribute("open", "");
}

function avisoFechado(titulo, texto) {
  progresso(0, 0);
  app.replaceChildren(el("section", { class: "sheet fim" }, estatueta(), el("h2", { text: titulo }), el("p", { text: texto })));
}

/* =====================================================================
   FASE 1: indicações da Academia
   ===================================================================== */
function faseIndicacoes(FIXO) {
  // FIXO: nome vindo do link pessoal; aí a tela de escolher o nome não aparece
  const STORE = "oscar-familia-2026-indicacoes" + (TESTE ? "-teste" + RODADA : "") + (FIXO ? "-" + FIXO : "");
  const ORDEM = ["intro"].concat(FIXO ? [] : ["quem"], BLOCOS.map((_, i) => "b" + i), ["rev", "fim"]);
  const TOTAL = ORDEM.length - 2; // sem a abertura e o fim
  const novo = () => ({ step: 0, nome: FIXO || "", resp: {}, extra: {}, porque: "" });
  let S = novo();
  try { const o = JSON.parse(localStorage.getItem(STORE) || "null"); if (o && typeof o === "object") S = Object.assign(S, o); } catch (e) {}
  // rascunho de quem enviou antes do recomeço: começa do zero
  if (S.enviadoEm && S.enviadoEm < VALE_DESDE) S = novo();
  if (FIXO) S.nome = FIXO;
  if (!(S.step >= 0 && S.step < ORDEM.length)) S.step = 0;
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} };
  const go = step => { S.step = step; save(); render(); topo(); };
  const enviados = {}; // nome -> true quando já há indicações guardadas

  const pos = nome => ORDEM.indexOf(nome);
  function render() {
    desenhar();
    // versão de teste (?teste=1): aviso no topo de cada tela
    const sec = TESTE && app.querySelector("section.sheet");
    if (sec && !sec.querySelector(".previa")) sec.prepend(el("p", { class: "previa", text: "Versão de teste: pode preencher à vontade. Nada daqui entra na contagem de verdade." }));
  }
  function desenhar() {
    progresso(S.step, TOTAL);
    const tela = ORDEM[S.step];
    if (tela === "intro") return intro();
    if (tela === "quem") return quem();
    if (tela[0] === "b") return bloco(BLOCOS[+tela.slice(1)]);
    if (tela === "rev") return revisao();
    return fim();
  }

  // categorias com pouca gente, que têm limite menor: " (no Agregado do Ano, até 2)"
  function menores() {
    const geral = OSCAR.escolhas || 1, por = {};
    BLOCOS.forEach(b => b.cats.forEach(c => { const m = maxDe(c); if (m < geral) (por[m] = por[m] || []).push(c.titulo); }));
    const nome = t => (/^(Participação|Mão)/.test(t) ? "na " : "no ") + t;
    const ms = Object.keys(por);
    return ms.length ? " (" + ms.map(m => (por[m].length <= 2 ? juntar(por[m].map(nome)) : "em " + por[m].length + " categorias com pouca gente") + ", até " + m).join("; ") + ")" : "";
  }
  // Abertura enxuta (pedido do Eduardo, 17/dez): o resto (pares, prato, outro nome, vô e vó) aparece na própria categoria.
  function intro() {
    const n = OSCAR.escolhas || 1;
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: FIXO ? FIXO + ", você agora faz parte da Academia da Família" : "Você agora faz parte da Academia da Família" }),
      el("p", { class: "lede", text: "Sua missão é indicar quem merece concorrer em cada categoria. Os mais indicados viram finalistas, e a família vota neles." }),
      el("h3", { text: "Como indicar" }),
      lista(["Em cada categoria, toque em até " + n + " nomes" + menores() + ".",
        "Pelo menos 1 deles deve ser do seu núcleo."].concat(OSCAR.finalistas ? ["Os " + OSCAR.finalistas + " mais indicados de cada categoria viram finalistas."] : [])),
      el("div", { class: "nucleo" },
        el("strong", { text: "O que é o seu núcleo" }),
        el("p", { text: "O vô e a vó tiveram 5 filhos. Cada filho ou filha forma um núcleo com a própria família: cônjuge, filhos, netos e quem namora ou é casado com eles." }),
        el("p", { text: "Ou seja: seu núcleo é o \"galho\" da família de onde você vem. Se você entrou na família por casamento ou namoro, é o núcleo da pessoa com quem você está. Amigos da família indicam livremente." })),
      sigilo("Indicações sigilosas", "Ninguém vai saber quem você indicou, nem os organizadores."),
      el("div", { class: "acoes so" }, el("button", { class: "btn largo", type: "button", id: "start", onclick: () => go(1), text: Object.values(S.resp).some(v => valores(v).length) ? "Continuar minhas indicações" : "Começar as indicações" }))));
  }

  function quem() {
    const err = el("div", { class: "err", role: "alert" });
    const marca = n => enviados[n] ? el("small", { class: "ja", text: "já enviou" }) : null;
    const botao = n => el("button", { class: "name", type: "button", "aria-pressed": String(S.nome === n), "data-nome": n,
      onclick: () => { S.nome = n; save(); grid.querySelectorAll(".name").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.nome === n))); err.textContent = ""; } },
      el("span", { text: n }), marca(n));
    const grid = el("div", { class: "names", role: "group", "aria-label": "Seu nome" }, OSCAR.academicos.map(botao));
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: "Quem é você na Academia?" }),
      el("p", { text: "Toque no seu nome." }),
      grid, err,
      acoes(() => go(0), el("button", { class: "btn", type: "button", id: "next", text: "Próximo",
        onclick: () => { if (!S.nome) { err.textContent = "Toque no seu nome para continuar."; return; } go(S.step + 1); } }))));
    // marca quem já enviou (sem mostrar nada do conteúdo)
    OSCAR.academicos.forEach(async n => {
      try { if (await enviouValendo(await idIndicacao(n))) { enviados[n] = true; const b = grid.querySelector('[data-nome="' + n + '"]'); if (b && !b.querySelector(".ja")) b.append(marca(n)); } } catch (e) {}
    });
  }

  // prazo: depois dele as indicações fecham (a versão de teste continua aberta)
  const fechar = () => avisoFechado("As indicações terminaram", "O prazo da Academia acabou " + dataDoPrazo(PRAZO).replace(/^[^,]+, /, "em ") + ". Obrigado! A votação abre em breve, neste mesmo link.");
  if (PRAZO && Date.now() >= PRAZO && !TESTE) return fechar();
  cronometro("Indicações abertas", TESTE ? null : fechar);

  if (FIXO) idIndicacao(FIXO).then(enviouValendo).then(v => { if (v) enviados[FIXO] = true; }).catch(() => {});

  function bloco(b) {
    const cats = b.cats.map(c => {
      const max = maxDe(c), nomes = nomesDe(podem(b, c));
      S.resp[c.id] = valores(S.resp[c.id]); S.extra = S.extra || {}; S.extra[c.id] = S.extra[c.id] || {};
      const sel = () => S.resp[c.id], extra = S.extra[c.id];
      const info = el("p", { class: "escolha-info" }), aviso = el("p", { class: "escolha-aviso", role: "status" });
      const escolhidos = el("div", { class: "escolhidos" }), pratos = el("div", { class: "pratos" });
      let pendente = "";                                   // Casal e Dupla: primeira pessoa tocada
      const chips = nomes.length ? el("div", { class: "chips", role: "group", "aria-label": c.titulo }, nomes.map(n =>
        el("button", { class: "chip", type: "button", "data-cat": c.id, "data-nome": n, "aria-pressed": "false", text: n, onclick: () => tocar(n) }))) : null;
      const cheio = () => sel().length >= max;
      function adicionar(v) {
        v = clean(v); if (!v) return false;
        if (sel().some(x => x.toLowerCase() === v.toLowerCase())) return false;
        if (cheio()) { aviso.textContent = "Você já escolheu " + max + ". Para trocar, tire um nome antes."; return false; }
        sel().push(v); return true;
      }
      function tirar(v) { S.resp[c.id] = sel().filter(x => x !== v); delete extra[v]; }
      function tocar(n) {
        aviso.textContent = "";
        if (c.par) {
          if (!pendente) { if (cheio()) aviso.textContent = "Você já formou " + max + " pares. Para trocar, tire um par antes."; else pendente = n; }
          else if (pendente === n) pendente = "";
          else { adicionar(pendente + " e " + n); pendente = ""; }
        } else if (sel().includes(n)) tirar(n);
        else adicionar(n);
        save(); pintar();
      }
      function pintar() {
        info.replaceChildren(el("span", { text: c.par ? "Forme até " + max + (max === 1 ? " par" : " pares") + ": toque em uma pessoa e depois na outra." : "Escolha até " + max + (max === 1 ? " nome." : " nomes.") }),
          el("b", { class: "conta" + (cheio() ? " cheio" : ""), text: sel().length + " de " + max }));
        if (chips) chips.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", String(c.par ? x.dataset.nome === pendente : sel().includes(x.dataset.nome))));
        // pares e nomes escritos à mão aparecem como etiquetas com X
        const soltos = c.par ? sel() : sel().filter(v => !nomes.includes(v));
        escolhidos.replaceChildren(...soltos.map(v => el("span", { class: "etiqueta" }, el("span", { text: v }),
          el("button", { type: "button", class: "tira", "aria-label": "Tirar " + v, text: "×", onclick: () => { tirar(v); save(); pintar(); } }))));
        if (c.par && pendente) escolhidos.append(el("span", { class: "etiqueta pendente", text: pendente + " e ..." }));
        if (c.prato) pratos.replaceChildren(...sel().map(v => {
          const i = el("input", { type: "text", class: "prato", "data-nome": v, maxlength: "60", autocapitalize: "sentences", placeholder: c.prato === "opcional" ? "Especialidade (opcional)" : "Qual prato?",
            "aria-label": (c.prato === "opcional" ? "Especialidade de " : "Prato de ") + v, oninput: e => { extra[v] = e.target.value; save(); } });
          i.value = extra[v] || "";
          return el("label", { class: "prato-linha" }, el("span", { text: v }), i);
        }));
      }
      // exceção: nome que não está na lista
      const outroInp = el("input", { type: "text", class: "outro-inp", maxlength: "80", autocapitalize: "words", placeholder: c.par ? "Os dois nomes (ex.: Ana e Pedro)" : "Nome" });
      const outroAdd = () => { aviso.textContent = ""; if (adicionar(outroInp.value)) { outroInp.value = ""; save(); pintar(); } };
      outroInp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); outroAdd(); } });
      const outro = el("details", { class: "outro" }, el("summary", { text: nomes.length ? "Não está na lista? Escrever outro nome" : "Escrever o nome" }),
        el("div", { class: "outro-linha" }, outroInp, el("button", { class: "btn mini", type: "button", text: "Incluir", onclick: outroAdd })));
      if (!nomes.length) outro.setAttribute("open", "");
      pintar();
      return el("div", { class: "cat", id: "cat_" + c.id }, el("h3", { class: "cat-titulo", text: c.titulo }), el("span", { class: "hint", text: c.dica }),
        c.explica ? el("p", { class: "explica", text: c.explica }) : null, info, chips, escolhidos, pratos, aviso, outro);
    });
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: b.titulo }), el("p", { text: b.desc }), el("p", { class: "lembrete", text: OSCAR.lembrete }),
      botaoLista("Ver a lista completa de quem pode ser indicado", "pequeno"),
      cats,
      acoes(() => go(S.step - 1), el("button", { class: "btn", type: "button", id: "next", onclick: () => go(S.step + 1), text: "Próximo" }))));
  }


  function mensagem() {
    const L = ["🏆 *OSCAR DA FAMÍLIA 2026*", "*Indicações de " + S.nome + "*", ""];
    BLOCOS.forEach(b => { L.push(b.emoji + " *" + b.titulo + "*"); b.cats.forEach(c => L.push("• " + c.titulo + ": " + (valores(S.resp[c.id]).map(n => comPrato(c, (S.extra || {})[c.id], n)).join(", ") || "—"))); L.push(""); });
    const pq = String(S.porque || "").trim(); if (pq) L.push("💬 *Por quê:* " + pq, "");
    L.push("🤫 Segredo da Academia");
    return L.join("\n");
  }

  function revisao() {
    const ta = el("textarea", { id: "porque", maxlength: "1500", placeholder: "Opcional", "aria-label": "Quer explicar alguma indicação?", oninput: e => { S.porque = e.target.value; save(); } });
    ta.value = S.porque || "";
    let total = 0, nCats = 0;
    const rev = el("div", { class: "programa review" }, BLOCOS.map(b => [el("h4", { text: b.titulo }),
      b.cats.map(c => { nCats++; const v = valores(S.resp[c.id]).map(n => comPrato(c, (S.extra || {})[c.id], n)).join(", "); if (v) total++;
        return el("div", { class: "linha" }, el("b", { text: c.titulo }), el("i", { "aria-hidden": "true" }), el("span", { class: v ? "" : "vazio", text: v || "em branco" })); })]));
    const vazias = [], semPrato = [];
    BLOCOS.forEach(b => b.cats.forEach(c => {
      const v = valores(S.resp[c.id]); if (!v.length) vazias.push(c.titulo);
      if (c.prato === true) v.forEach(n => { if (!clean(((S.extra || {})[c.id] || {})[n])) semPrato.push(n); });
    }));
    const faltam = vazias.length || semPrato.length ? el("div", { class: "faltam" },
      vazias.length ? el("p", { text: (vazias.length === 1 ? "Ficou em branco: " : "Ficaram em branco: ") + juntar(vazias) + ". Se puder, volte e indique pelo menos um nome em cada categoria." }) : null,
      semPrato.length ? el("p", { text: "Na Mão na Massa, falta o prato de " + juntar(semPrato) + "." }) : null) : null;
    const err = el("div", { class: "err", role: "alert" });
    const reserva = el("div", { class: "reserva hidden" },
      el("p", { class: "nota", text: "Se não der certo de jeito nenhum, dá para mandar pelo WhatsApp. Só que aí quem receber vai ver suas indicações." }),
      el("div", { class: "acoes so" }, el("a", { class: "link ouro", id: "wa", target: "_blank", rel: "noopener", href: "#",
        onclick: e => { e.currentTarget.href = "https://wa.me/?text=" + encodeURIComponent(mensagem()); }, text: "Mandar pelo WhatsApp" })));
    const send = el("button", { class: "btn largo", type: "button", id: "send", text: "Enviar indicações" });
    send.addEventListener("click", async () => {
      if (total === 0 && !confirm("Você não indicou ninguém. Enviar mesmo assim?")) return;
      if (total > 0 && vazias.length && !confirm((vazias.length === 1 ? "Uma categoria ficou" : vazias.length + " categorias ficaram") + " em branco. Enviar mesmo assim?")) return;
      if (enviados[S.nome] && S.enviadoComo !== S.nome &&
          !confirm(S.nome + " já enviou indicações. Enviar de novo substitui as anteriores. Continuar?")) return;
      send.disabled = true; send.textContent = "Guardando…"; err.textContent = "";
      try {
        const corpo = { tipo: "indicacoes", edicao: OSCAR.edicao, nome: S.nome, resp: {}, porque: String(S.porque || "").trim(), em: new Date().toISOString() };
        corpo.v = 2; corpo.extra = {};
        BLOCOS.forEach(b => b.cats.forEach(c => {
          corpo.resp[c.id] = valores(S.resp[c.id]);
          const ex = {}; if (c.prato) corpo.resp[c.id].forEach(n => { const p = clean(((S.extra || {})[c.id] || {})[n]); if (p) ex[n] = p; });
          if (Object.keys(ex).length) corpo.extra[c.id] = ex;
        }));
        await gravar(await idIndicacao(S.nome), await cifrar(corpo), false);
        S.enviadoComo = S.nome; S.enviadoEm = Date.now(); save(); go(pos("fim"));
      } catch (e) {
        send.disabled = false; send.textContent = "Tentar de novo";
        err.textContent = "Não consegui guardar agora. Confira a internet e toque em Tentar de novo.";
        reserva.classList.remove("hidden");
      }
    });
    app.replaceChildren(
      el("section", { class: "sheet" },
        el("h2", { text: "Quer explicar alguma indicação?" }),
        el("p", { text: "Opcional. Se quiser, conte o porquê de alguma escolha. Ajuda a Academia na hora de montar os indicados." }), ta),
      el("section", { class: "sheet" },
        el("h2", { text: "Confira suas indicações" }),
        el("p", { id: "contagem", text: S.nome + ", você indicou " + total + " de " + nCats + " categorias." }),
        faltam, rev,
        acoes(() => go(S.step - 1), send), err, reserva,
        el("p", { class: "nota", text: "Suas indicações ficam guardadas em segredo para a contagem da Academia." })));
  }

  function fim() {
    app.replaceChildren(el("section", { class: "sheet fim" }, estatueta(),
      el("h2", { text: "Indicações guardadas" }),
      el("p", { text: "A Academia agradece, " + S.nome + ". Agora é segredo até a grande noite." }),
      el("p", { class: "nota", text: "Quer mudar alguma coisa? Volte, ajuste e envie de novo: vale a última versão." }),
      el("div", { class: "acoes so" }, el("button", { class: "link ouro", type: "button", onclick: () => go(pos("rev")), text: "Voltar às indicações" })),
      TESTE ? el("div", { class: "acoes so", style: "margin-top:0" }, el("a", { class: "link ouro", id: "verVotacao", href: "?previa=votacao", text: "Ver como vai ser a votação" })) : null,
      FIXO ? null : el("div", { class: "acoes so", style: "margin-top:0" }, el("button", { class: "link", type: "button", id: "reset", text: "Outra pessoa vai usar este celular",
        onclick: () => { if (confirm("Apagar as indicações deste celular e começar do zero?")) { S = novo(); save(); render(); window.scrollTo(0, 0); } } }))));
  }
  render();
}

/* =====================================================================
   FASE 2: votação da família (blocos; a Personalidade do Ano é no papel)
   ===================================================================== */
function faseVotacao(FIXO) {
  const EXEMPLO = ["Indicado A", "Indicado B", "Indicado C"];
  const blocos = BLOCOS.map(b => Object.assign({}, b, { cats: b.cats
    .map(c => Object.assign({}, c, { indicados: PREVIA ? EXEMPLO.map(n => c.par ? n + " e par" : n) : (c.indicados || []).filter(Boolean) }))
    .filter(c => c.indicados.length) })).filter(b => b.cats.length);
  if (!blocos.length) return avisoFechado("A votação abre em breve", "Os indicados ainda estão sendo definidos. Volte neste mesmo link.");

  const STORE = "oscar-familia-2026-votacao" + (TESTE ? "-teste" + RODADA : "") + (PREVIA ? "-previa" : "");
  const TOTAL = blocos.length + 2;
  const novo = () => ({ step: 0, nome: "", voto: {}, slot: "" });
  let S = novo();
  try { const o = JSON.parse(localStorage.getItem(STORE) || "null"); if (o && typeof o === "object") S = Object.assign(S, o); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} };
  if (FIXO && !S.nome) S.nome = FIXO;
  const go = step => { S.step = step; save(); render(); topo(); };
  document.getElementById("sub").textContent = "Votação da família";
  document.title = "Oscar da Família 2026 · Votação";

  function render() {
    progresso(S.step, TOTAL);
    if (S.step === 0) return intro();
    if (S.step === 1) return quem();
    if (S.step < 2 + blocos.length) return bloco(blocos[S.step - 2]);
    if (S.step === TOTAL) return revisao();
    return fim();
  }
  const faixaPrevia = () => PREVIA ? el("p", { class: "previa", text: "Prévia da votação: os nomes são de exemplo e nada é guardado." }) : null;

  function intro() {
    app.replaceChildren(el("section", { class: "sheet" }, faixaPrevia(),
      el("h2", { text: "Chegou a hora de votar" }),
      el("p", { class: "lede", text: "A Academia escolheu os indicados de cada categoria. Agora quem decide é a família. Os vencedores só serão revelados na grande noite." }),
      sigilo("Voto secreto", "Ninguém vai saber em quem você votou, nem os organizadores. A contagem mostra só o total de votos de cada indicado."),
      el("h3", { text: "Como votar" }),
      lista(["Em cada categoria, toque no nome que você quer que ganhe.",
        "Se não quiser votar em alguma categoria, é só deixar sem escolher.",
        "Um voto por pessoa. Mudou de ideia? Abra o link de novo no mesmo celular e envie outra vez: vale o último.",
        "A Personalidade do Ano não está aqui: ela é votada no papel, na noite da festa."]),
      el("p", { class: "segredo", text: "Vote com o coração: ninguém vai saber em quem você votou." }),
      el("div", { class: "acoes so" }, el("button", { class: "btn largo", type: "button", id: "start", onclick: () => go(1), text: S.nome ? "Continuar meu voto" : "Começar a votar" }))));
  }

  function quem() {
    const err = el("div", { class: "err", role: "alert" });
    const inp = el("input", { type: "text", id: "eleitor", autocomplete: "name", autocapitalize: "words", maxlength: "80", placeholder: "Nome e sobrenome",
      oninput: e => { S.nome = e.target.value; save(); err.textContent = ""; } });
    inp.value = S.nome || "";
    app.replaceChildren(el("section", { class: "sheet" }, faixaPrevia(),
      el("h2", { text: "Quem está votando?" }),
      el("p", { text: "Escreva seu nome do jeito que a família te conhece. Ele serve só para contar um voto por pessoa e nunca aparece junto do seu voto." }),
      el("div", { class: "cat" }, el("label", { for: "eleitor", text: "Seu nome" }), inp),
      err,
      acoes(() => go(0), el("button", { class: "btn", type: "button", id: "next", text: "Próximo",
        onclick: () => { if (clean(S.nome).length < 2) { err.textContent = "Escreva seu nome para continuar."; return; } go(2); } }))));
  }

  function bloco(b) {
    const cats = b.cats.map(c => {
      const grupo = el("div", { class: "opcoes", role: "radiogroup", "aria-label": c.titulo }, c.indicados.map(n =>
        el("button", { class: "opcao", type: "button", role: "radio", "aria-checked": String(S.voto[c.id] === n), "data-cat": c.id, "data-nome": n,
          onclick: () => { S.voto[c.id] = S.voto[c.id] === n ? "" : n; save();
            grupo.querySelectorAll(".opcao").forEach(o => o.setAttribute("aria-checked", String(S.voto[c.id] === o.dataset.nome))); } }, el("span", { text: n }))));
      return el("div", { class: "cat" }, el("h3", { class: "cat-titulo", text: c.titulo }), el("span", { class: "hint", text: c.dica }), c.explica ? el("p", { class: "explica", text: c.explica }) : null, grupo);
    });
    app.replaceChildren(el("section", { class: "sheet" }, faixaPrevia(),
      el("h2", { text: b.titulo }), el("p", { text: "Toque no nome para votar. Tocar de novo desmarca." }),
      cats,
      acoes(() => go(S.step - 1), el("button", { class: "btn", type: "button", id: "next", onclick: () => go(S.step + 1), text: "Próximo" }))));
  }

  function revisao() {
    let total = 0, nCats = 0;
    const rev = el("div", { class: "programa review" }, blocos.map(b => [el("h4", { text: b.titulo }),
      b.cats.map(c => { nCats++; const v = c.indicados.includes(S.voto[c.id]) ? S.voto[c.id] : ""; if (v) total++;
        return el("div", { class: "linha" }, el("b", { text: c.titulo }), el("i", { "aria-hidden": "true" }), el("span", { class: v ? "" : "vazio", text: v || "sem voto" })); })]));
    const err = el("div", { class: "err", role: "alert" });
    const send = el("button", { class: "btn largo", type: "button", id: "send", text: PREVIA ? "Enviar voto (prévia)" : "Enviar meu voto" });
    send.addEventListener("click", async () => {
      if (total === 0 && !confirm("Você não votou em nenhuma categoria. Enviar mesmo assim?")) return;
      if (PREVIA) { S.enviadoEm = Date.now(); save(); return go(TOTAL + 1); }
      send.disabled = true; send.textContent = "Guardando…"; err.textContent = "";
      try {
        const corpo = { tipo: "voto", edicao: OSCAR.edicao, nome: clean(S.nome), votos: {}, em: new Date().toISOString() };
        blocos.forEach(b => b.cats.forEach(c => corpo.votos[c.id] = c.indicados.includes(S.voto[c.id]) ? S.voto[c.id] : ""));
        const x = await cifrar(corpo);
        if (S.slot) await gravar(S.slot, x, false);       // já votou neste celular: substitui
        else {
          let n = 1, r;
          while ((r = await gravar(idVoto(n), x, true)) === "ocupado") { n++; if (n > 2000) throw new Error("sem vaga"); }
          S.slot = idVoto(n);
        }
        S.enviadoEm = Date.now(); save(); go(TOTAL + 1);
      } catch (e) {
        send.disabled = false; send.textContent = "Tentar de novo";
        err.textContent = "Não consegui guardar agora. Confira a internet e toque em Tentar de novo.";
      }
    });
    app.replaceChildren(el("section", { class: "sheet" }, faixaPrevia(),
      el("h2", { text: "Confira seu voto" }),
      el("p", { id: "contagem", text: clean(S.nome) + ", você votou em " + total + " de " + nCats + " categorias." }),
      rev, sigilo("Voto secreto", "Ninguém vai saber em quem você votou.", true), acoes(() => go(S.step - 1), send), err));
  }

  function fim() {
    app.replaceChildren(el("section", { class: "sheet fim" }, estatueta(), faixaPrevia(),
      el("h2", { text: PREVIA ? "Fim da prévia" : "Voto registrado" }),
      el("p", { text: PREVIA ? "É assim que a família vai votar quando os indicados estiverem definidos." : "Obrigado, " + clean(S.nome) + ". Agora é esperar a grande noite." }),
      sigilo("Voto secreto", "Ninguém vai saber em quem você votou.", true),
      el("p", { class: "nota", text: "Mudou de ideia? Volte, ajuste e envie de novo: vale o último voto deste celular." }),
      el("div", { class: "acoes so" }, el("button", { class: "link ouro", type: "button", onclick: () => go(TOTAL), text: "Voltar ao meu voto" })),
      el("div", { class: "acoes so", style: "margin-top:0" }, el("button", { class: "link", type: "button", id: "reset", text: "Outra pessoa vai votar neste celular",
        onclick: () => { if (confirm("Começar um voto novo para outra pessoa? O voto já enviado continua valendo.")) { S = novo(); save(); render(); window.scrollTo(0, 0); } } }))));
  }
  render();
}

/* ---------- qual fase mostrar ---------- */
nomeDoLink().catch(() => "").then(fixo => {
  if (FASE === "indicacoes") faseIndicacoes(fixo);
  // a votação tem página própria (votacao/): este link só leva até lá
  else if (FASE === "votacao") location.replace("votacao/" + (PREVIA ? "?previa=1" : TESTE ? "?teste=1" : ""));
else if (FASE === "encerrado") avisoFechado("As indicações estão encerradas", "Obrigado, Academia. A votação abre em breve, neste mesmo link.");
  else avisoFechado("A votação está encerrada", "Obrigado por votar. Os vencedores serão revelados na grande noite.");
});
})();
