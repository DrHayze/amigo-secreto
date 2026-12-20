/* Oscar da Família 2026: votação da família (página própria, em oscar/votacao/).
   As categorias, as turmas e os finalistas vêm do ../dados.js (o mesmo arquivo das indicações); a configuração
   da votação vem do config.js. Os votos vão cifrados para o mesmo banco e no mesmo formato que o painel e a
   contagem já leem (documentos "oscar26-votacao-vaga-NNNN"). Esta página nunca lê nem escreve os documentos
   das indicações. A última etapa do voto é a primeira fase da Personalidade do Ano (config.js): um nome entre todos
   os que concorrem; a escolha vai no mesmo voto, num campo à parte ("personalidade"). */
(() => {
"use strict";
// celular antigo (iPhone com iOS 12 ou 13) não tem replaceChildren: sem isto a tela ficaria vazia
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...nos) { while (this.lastChild) this.removeChild(this.lastChild); this.append(...nos); };
const OSCAR = window.OSCAR, CFG = window.OSCAR_VOTACAO || {};
const app = document.getElementById("app"), prog = document.getElementById("prog"), stepLabel = document.getElementById("stepLabel");
const params = new URLSearchParams(location.search);
const PREVIA = ["1", "votacao"].includes(params.get("previa"));   // nomes de exemplo, nada é guardado
const TESTE = !PREVIA && params.get("teste") === "1";            // guarda em documentos de teste, fora da contagem

/* ---------- utilidades ---------- */
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach(c => c != null && c !== false && n.append(c));
  return n;
};
const clean = s => String(s || "").replace(/\s+/g, " ").trim();
// nomes parecidos (sem acento, maiúscula ou pontuação): serve para avisar de nome repetido, nunca para juntar pessoas
const chave = s => clean(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9& ]+/g, " ").replace(/\s+/g, " ").trim();
// a pessoa que vota: aqui o acento conta, porque "Vô" e "Vó" são duas pessoas
const pessoa = s => clean(s).normalize("NFC").toLowerCase();
const juntar = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " e " + xs[xs.length - 1];
const porNome = (a, b) => a.localeCompare(b, "pt-BR");
// "Victor (primo)" -> ["Victor", "primo"]
const partes = n => { const m = /^(.*?)\s*\(([^()]+)\)$/.exec(n); return m ? [m[1], m[2]] : [n, ""]; };
const lista = itens => el("ul", { class: "losango" }, itens.map(t => el("li", { text: t })));
const CADEADO = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M6 12V8a6 6 0 0 1 12 0v4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="2.5" y="12" width="19" height="14" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 16.5l2.2 2.2-2.2 2.2-2.2-2.2z" fill="currentColor"/></svg>';
const sigilo = (titulo, texto, mini) => { const i = el("span", { class: "sigilo-icone" }); i.innerHTML = CADEADO;
  return el("div", { class: "sigilo" + (mini ? " mini" : ""), role: "note" }, i, el("div", {}, el("strong", { text: titulo }), texto ? el("p", { text: texto }) : null)); };
// envelope lacrado: o voto só "abre" na noite da festa
const ENVELOPE = '<svg class="envelope" viewBox="0 0 132 92" aria-hidden="true"><defs><linearGradient id="gv" x1="0" x2="1"><stop offset="0" stop-color="#7a5a22"/><stop offset=".38" stop-color="#f7e9bb"/><stop offset=".55" stop-color="#d3b05c"/><stop offset="1" stop-color="#8a6a2f"/></linearGradient></defs>' +
  '<rect x="6" y="12" width="120" height="74" fill="#15110b" stroke="url(#gv)" stroke-width="1.5"/><path d="M6 86 52 47M126 86 80 47" fill="none" stroke="url(#gv)" stroke-width="1" opacity=".5"/>' +
  '<path d="M6 12 66 56 126 12" fill="#1b160e" stroke="url(#gv)" stroke-width="1.5" stroke-linejoin="round"/>' +
  '<g class="lacre"><path d="M66 40 82 56 66 72 50 56Z" fill="url(#gv)"/><path d="M66 48 74 56 66 64 58 56Z" fill="none" stroke="#1c1508" stroke-width="1.2" opacity=".7"/></g></svg>';
const envelope = () => { const d = document.createElement("div"); d.innerHTML = ENVELOPE; return d.firstChild; };
function progresso(step, total) {
  const show = step >= 1 && step <= total;
  prog.classList.toggle("hidden", !show); stepLabel.classList.toggle("hidden", !show);
  if (!show) return;
  prog.replaceChildren(...Array.from({ length: total }, (_, i) => el("li", { class: i + 1 < step ? "feito" : (i + 1 === step ? "atual" : "") })));
  stepLabel.textContent = "Etapa " + step + " de " + total;
}
function aviso(titulo, texto) {
  progresso(0, 0);
  const est = document.querySelector(".hero .statue");
  let figura = null;
  if (est) { const d = document.createElement("div"); d.innerHTML = est.outerHTML.replace(/id="gh"/, 'id="gf"').replace(/url\(#gh\)/, "url(#gf)"); figura = d.firstChild; }
  app.replaceChildren(el("section", { class: "sheet fim" }, figura, el("h2", { text: titulo }), el("p", { text: texto })));
}
if (!OSCAR || !Array.isArray(OSCAR.blocos)) return aviso("A votação não carregou", "Confira a internet e atualize a página.");

/* ---------- nuvem (o mesmo banco e as mesmas chaves do site das indicações) ---------- */
const FB = { apiKey: "AIzaSyAbsbYtIctQv0Phy0EX5CMz5HAqDNWhc3E", projectId: "amigo-secreto-6c3a4" };
const CLAUDE_PUB = {"kty":"RSA","n":"ojRAzVv40jQDdrKjsalYFCNt7_ipfCTeUO_zeuhGWkc7_IUPKJtKnOTSqT8m7FDOGd49vnHICNX0nau6zXlc9M8SF2P7pOojk94Ic_yVA_UvKTgaxAHiVohOANqnhVth_IcVsX9RrEUakkW9jCgFCILygzbvjHV_lA5l1lrx2qCXKxnS5J0gtjMM8CGfUm4keJUjyhFZmEsH2reFuPWyMyZW8qp07iFAEkGe0f8RN0W8Yf1fSb7rjIacqg4p5Z4ubryv7pNtEYKt3Zryx6ikumvpmrwvZZet1cPMswXrPuT8mPZTVAatTYgpG67D2urR50EeC-_1IWLENDgFH6sb0Q","e":"AQAB","alg":"RSA-OAEP-256"};
// Chave só do painel do Eduardo (painel.html): cada voto também é cifrado para ela.
const PAINEL_PUB = {"kty":"RSA","n":"3NnMJWRs3NOs0M-T7-UpSQngjtH7IL5gEDxQB_oZNIOPtyRTzbAJDgKkPutrxEvt5AHZWKMZpBoqM-kaA3n4EDIdJa2JedRqseHLWqYDtItY_VLQxycelMcZ80wI4JMx7Nt7i07a9_HF0nQpXFEJHty1UlNImNjJVVqYnmgC88uq7-vL1U2rq3gpa4dZEPtTGmQdcxfHh1TI_TzNdWovmvDqO-qqSKGkL8N_qCZtXdzrTeinyBoC2Kt51ZWwjG_nhzB9a2OOERdSh9XXke_R9FM0WyJULPu5ARBmj_SN1VgTnMBvUjyFFcUbwxIXMglV2FWFk2IsfW1zuE05Lt89xw","e":"AQAB","alg":"RSA-OAEP-256"};
const DOC_BASE = window.OSCAR_DOC_BASE ||
  "https://firestore.googleapis.com/v1/projects/" + FB.projectId + "/databases/(default)/documents/c/";
const docUrl = (id, extra) => DOC_BASE + id + "?key=" + encodeURIComponent(FB.apiKey) + (extra || "");
const RODADA = OSCAR.rodadaTeste > 1 ? "r" + OSCAR.rodadaTeste : "";     // rodada atual dos testes (dados.js)
const PREFIXO = TESTE ? "oscar26teste" + RODADA : "oscar26";
// vagas numeradas em sequência: é assim que o painel e a contagem acham os votos (o banco não deixa listar)
const idVaga = n => PREFIXO + (TESTE ? "-tvoto-" : "-votacao-") + "vaga-" + String(n).padStart(4, "0");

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
// soNovo: só cria (devolve "ocupado" se o documento já existe)
async function gravar(id, x, soNovo) {
  const r = await pedir(docUrl(id, soNovo ? "&currentDocument.exists=false" : ""), {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { x: { stringValue: x }, t: { integerValue: String(Date.now()) } } }) });
  if (soNovo && (r.status === 400 || r.status === 409)) return "ocupado";
  if (!r.ok) throw new Error("HTTP " + r.status);
  return "ok";
}
const b64 = u8 => { let s = ""; u8.forEach(c => s += String.fromCharCode(c)); return btoa(s); };
// formato o2: o conteúdo vai cifrado uma vez, e a chave dele duas (para a contagem do Claude e para o painel)
async function cifrar(obj) {
  const segredo = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey("raw", segredo, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(obj))));
  const embrulha = async jwk => {
    const pk = await crypto.subtle.importKey("jwk", Object.assign({}, jwk, { ext: true }), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
    return b64(new Uint8Array(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pk, segredo)));
  };
  return "o2." + (await embrulha(CLAUDE_PUB)) + "." + (await embrulha(PAINEL_PUB)) + "." + b64(iv) + "." + b64(ct);
}
// primeira vaga livre: olha um lote de vagas de uma vez, em vez de tentar gravar de uma em uma
const LOTE = 20, MAX_VAGAS = 3000;
async function primeiraLivre() {
  for (let ini = 1; ini <= MAX_VAGAS; ini += LOTE) {
    const tem = await Promise.all(Array.from({ length: LOTE }, (_, i) => existe(idVaga(ini + i))));
    const k = tem.indexOf(false);
    if (k >= 0) return ini + k;
  }
  throw new Error("sem vaga");
}
// guarda o voto: na vaga que este celular já usou para esta pessoa, ou na primeira livre
// (se outra pessoa pegar a mesma vaga no mesmo instante, passa para a seguinte)
async function guardarVoto(x, vagaConhecida) {
  if (vagaConhecida) { await gravar(vagaConhecida, x, false); return vagaConhecida; }
  let n = await primeiraLivre();
  for (let tentativa = 0; tentativa < 60; tentativa++, n++) if (await gravar(idVaga(n), x, true) === "ok") return idVaga(n);
  throw new Error("sem vaga");
}

/* ---------- quem vota: os nomes das turmas do dados.js e quem mais o config.js incluir ---------- */
// "concorre": o nome vem de uma turma do dados.js (quem só vota, pela lista "eleitores" do config.js, não concorre a nada).
// O config.js pode trocar o título de uma turma só para esta página (turmas: { id: { titulo, um } }).
const TURMAS = OSCAR.turmas || {}, AJUSTE = CFG.turmas || {};
const GRUPOS = Object.keys(TURMAS).map(id => Object.assign({}, TURMAS[id], AJUSTE[id], { id, concorre: true }))
  .concat((CFG.eleitores || []).map((g, i) => Object.assign({ titulo: "Mais gente da família" }, g, { id: "extra" + i, concorre: false })))
  .map(g => ({ id: g.id, concorre: g.concorre, titulo: g.titulo || g.id, um: g.um, rotulo: g.rotulo || {}, nomes: [...new Set((g.nomes || []).map(clean).filter(Boolean))] }))
  .filter(g => g.nomes.length);
// um nome que aparece em mais de uma turma ganha o complemento da turma: "Victor (primo)", "Victor (da Maria Eduarda)"
const vezes = {}; GRUPOS.forEach(g => new Set(g.nomes.map(chave)).forEach(k => vezes[k] = (vezes[k] || 0) + 1));
GRUPOS.forEach(g => g.rotulos = g.nomes.map(n => vezes[chave(n)] > 1 ? n + " (" + (g.rotulo[n] || g.um || g.titulo.toLowerCase()) + ")" : n).sort(porNome));
const ROTULOS = GRUPOS.flatMap(g => g.rotulos);
// na tela "Quem está votando?" vai uma lista só, em ordem alfabética, sem separar por turma (pedido do Eduardo, 20/dez)
const NA_TELA = [...new Set(ROTULOS)].sort(porNome);
// nome que aparece embaixo de um nome curto, ex. "Vô" -> "Sebastião" (config.js). Só na tela: o voto guarda "Vô".
const completoDe = n => clean((CFG.nomeCompleto || {})[n]);
const completo = n => completoDe(n) ? el("small", { class: "completo", text: completoDe(n) }) : null;

/* ---------- Personalidade do Ano: a primeira fase é nesta página (config.js) ----------
   Concorrem todos os nomes das turmas do dados.js, menos os que o config.js põe em "fora" (escritos como aparecem na
   lista; o acento conta). A ordem na tela é sempre a alfabética: são muitos nomes para a pessoa procurar. */
const PERS = CFG.personalidade && typeof CFG.personalidade === "object" ? CFG.personalidade : null;
const TITULO_PERS = clean((PERS || {}).titulo) || "Personalidade do Ano", FINAL_PERS = (PERS || {}).finalistas > 0 ? PERS.finalistas : 4;
const FORA_PERS = ((PERS || {}).fora || []).map(pessoa);
const CANDIDATOS = !PERS ? [] : [...new Set(GRUPOS.filter(g => g.concorre).flatMap(g => g.rotulos))].filter(n => !FORA_PERS.includes(pessoa(n))).sort(porNome);
const TEM_PERS = CANDIDATOS.length > 1;

/* ---------- cédula: categorias e indicados ---------- */
const LETRAS = "ABCDEFGHIJKL".split("");
const finalistasDe = c => c.finalistas || OSCAR.finalistas || 3;
// os finalistas de verdade só aparecem com a votação aberta; na prévia (e no teste antes de abrir) os nomes são de exemplo
const DE_EXEMPLO = PREVIA || OSCAR.fase !== "votacao";
const exemplo = c => Array.from({ length: finalistasDe(c) }, (_, i) => c.par ? "Indicado " + LETRAS[2 * i] + " e Indicado " + LETRAS[2 * i + 1] : "Indicado " + LETRAS[i]);
const BLOCOS = OSCAR.blocos.map(b => Object.assign({}, b, { cats: b.cats
  .map(c => Object.assign({}, c, { indicados: DE_EXEMPLO ? exemplo(c) : [...new Set((c.indicados || []).map(clean).filter(Boolean))] }))
  .filter(c => c.indicados.length) })).filter(b => b.cats.length);
const CATS = BLOCOS.flatMap(b => b.cats);
const detalheDe = (c, n) => DE_EXEMPLO ? (c.prato === true ? "prato de exemplo" : "") : clean(((CFG.detalhes || {})[c.id] || {})[n]);
const explicaDe = c => clean((CFG.explica || {})[c.id]) || clean(c.explica);
// ordem sorteada, mas sempre a mesma neste celular (a semente fica guardada com o rascunho do voto)
function sorteio(itens, semente, sal) {
  let h = 2166136261 >>> 0;
  for (const ch of semente + "|" + sal) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = itens.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- prazo e cronômetro ---------- */
const PRAZO = CFG.prazo && !isNaN(Date.parse(CFG.prazo)) ? new Date(CFG.prazo) : null;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
function dataDoPrazo(d) {
  const p = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = t => (p.find(x => x.type === t) || {}).value || "";
  return g("weekday").replace("-feira", "") + ", " + g("day") + " de " + MESES[+g("month") - 1] + ", às " + g("hour") + "h" + (g("minute") === "00" ? "" : g("minute"));
}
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

/* =====================================================================
   A votação
   ===================================================================== */
function votacao() {
  const STORE = "oscar26-votacao-v2" + (TESTE ? "-teste" + RODADA : "") + (PREVIA ? "-previa" : "");
  const ORDEM = ["intro", "quem"].concat(BLOCOS.map((_, i) => "b" + i), TEM_PERS ? ["pers"] : [], ["rev", "fim"]);
  const NCATS = CATS.length + (TEM_PERS ? 1 : 0);          // a Personalidade do Ano conta como uma categoria
  const TOTAL = ORDEM.length - 2;                         // sem a abertura e o fim
  const pos = nome => ORDEM.indexOf(nome);
  // "vaga": documento em que este voto já foi guardado ("Não sou eu" depois de enviar corrige o mesmo documento)
  const novo = () => ({ step: 0, nome: "", lista: true, escrito: "", voto: {}, pers: "", vaga: "", enviadoComo: "", semente: String(Math.floor(Math.random() * 1e9)) });
  const ler = (k, padrao) => { try { const o = JSON.parse(localStorage.getItem(k) || "null"); return o && typeof o === "object" ? o : padrao; } catch (e) { return padrao; } };
  let S = Object.assign(novo(), ler(STORE, {}));
  if (!(S.step >= 0 && S.step < ORDEM.length)) S.step = 0;
  if (!S.voto || typeof S.voto !== "object") S.voto = {};
  // vaga que cada pessoa já usou neste celular: mudar o voto troca o mesmo documento, em vez de criar outro
  const VAGAS = ler(STORE + "-vagas", {});
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} };
  const saveVagas = () => { try { localStorage.setItem(STORE + "-vagas", JSON.stringify(VAGAS)); } catch (e) {} };
  let fechada = false;
  const real = !PREVIA && !TESTE;
  // Antes de guardar, confere se a votação continua aberta: o dados.js pode ter mudado com esta página aberta.
  // Se não der para conferir (internet ruim), segue: é melhor aceitar um voto do que barrar por uma falha.
  async function fechou() {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 6000);
    try {
      const r = await fetch("../dados.js?t=" + Date.now(), { cache: "no-store", signal: ac.signal });
      const m = r.ok && /^\s*fase:\s*"([^"]*)"/m.exec(await r.text());
      return !!m && m[1] !== "votacao";
    } catch (e) { return false; } finally { clearTimeout(tm); }
  }
  const calmo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ao mudar de etapa a tela para nas etapas; o cabeçalho grande só aparece inteiro na abertura
  const subir = () => {
    const alvo = prog.classList.contains("hidden") ? app : prog;
    const y = S.step === 0 ? 0 : Math.max(0, alvo.getBoundingClientRect().top + window.scrollY - 16);
    window.scrollTo({ top: y, behavior: calmo ? "auto" : "smooth" });
  };
  const go = step => { if (fechada) return; S.step = step; save(); render(); subir(); };
  const votoDe = c => c.indicados.includes(S.voto[c.id]) ? S.voto[c.id] : "";
  const persDe = () => CANDIDATOS.includes(S.pers) ? S.pers : "";
  const ordemDos = c => CFG.ordem === "alfabetica" ? c.indicados.slice().sort((a, b) => a.localeCompare(b, "pt-BR")) : sorteio(c.indicados, S.semente, c.id);

  function render() {
    progresso(S.step, TOTAL);
    const tela = ORDEM[S.step];
    if (tela === "intro") intro(); else if (tela === "quem") quem(); else if (tela[0] === "b") bloco(BLOCOS[+tela.slice(1)]);
    else if (tela === "pers") personalidade(); else if (tela === "rev") revisao(); else fim();
    // prévia e versão de teste: aviso no topo de todas as telas
    const texto = PREVIA ? "Prévia da votação: os indicados são de exemplo e nada é guardado."
      : TESTE ? "Versão de teste: pode votar à vontade. Nada daqui entra na contagem de verdade." : "";
    const sec = texto && app.querySelector("section.sheet");
    if (sec) sec.prepend(el("p", { class: "previa", text: texto }));
  }

  function intro() {
    const comecou = !!S.nome || Object.values(S.voto).some(Boolean) || !!S.pers;
    const branco = "Não quer votar em alguma? É só deixar em branco.";
    const umaVez = "Cada pessoa vota uma vez. Dá para mudar o voto " + (PRAZO ? "até o fim da votação." : "enquanto a votação estiver aberta.");
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: "Chegou a hora de votar" }),
      el("p", { class: "lede", text: "A Academia escolheu os indicados. Agora quem decide é a família." }),
      el("h3", { text: "Como votar" }),
      lista(TEM_PERS
        ? ["São " + NCATS + " categorias. Em " + CATS.length + ", você escolhe entre os indicados da Academia: toque em quem você quer que ganhe.",
          "A última é a " + TITULO_PERS + ": nela todo mundo concorre junto. Os " + FINAL_PERS + " mais votados vão para a final, na noite da festa, com voto no papel.",
          branco, umaVez]
        : ["São " + CATS.length + " categorias. Em cada uma, toque em quem você quer que ganhe.", branco, umaVez]),
      sigilo("Voto secreto", "Ninguém vai saber em quem você votou, nem os organizadores."),
      TEM_PERS ? null : el("p", { class: "nota", text: "A Personalidade do Ano fica para a noite da festa, com voto no papel." }),
      el("div", { class: "acoes so" }, el("button", { class: "btn largo", type: "button", id: "start", onclick: () => go(1), text: comecou ? "Continuar meu voto" : "Começar a votar" }))));
  }

  function quem() {
    const err = el("div", { class: "err", role: "alert" });
    const pintar = () => caixa.querySelectorAll(".eleitor").forEach(b => b.setAttribute("aria-pressed", String(!!S.lista && b.dataset.nome === S.nome)));
    const botao = n => { const [nome, comp] = partes(n);
      return el("button", { class: "eleitor", type: "button", "data-nome": n, "aria-pressed": "false",
        onclick: () => { S.nome = n; S.lista = true; S.escrito = ""; inp.value = ""; save(); pintar(); err.textContent = ""; } },
        el("span", { text: nome }), comp ? el("small", { text: comp }) : null, completo(n),
        VAGAS[pessoa(n)] ? el("small", { class: "ja", text: "já votou neste celular" }) : null); };
    const caixa = el("div", { class: "eleitores", role: "group", "aria-label": "Nomes da família" }, NA_TELA.map(botao));
    const inp = el("input", { type: "text", id: "eleitor", autocomplete: "name", autocapitalize: "words", maxlength: "60", placeholder: "Nome e sobrenome",
      oninput: e => { S.escrito = e.target.value; S.lista = false; S.nome = clean(S.escrito); save(); pintar(); err.textContent = ""; } });
    inp.value = S.lista ? "" : (S.escrito || "");
    const fora = el("details", { class: "fora" }, el("summary", { text: "Meu nome não está na lista" }),
      el("label", { for: "eleitor", text: "Escreva seu nome do jeito que a família te conhece" }), inp);
    if (!S.lista && S.escrito) fora.setAttribute("open", "");
    const avancar = () => {
      if (S.lista) { if (!ROTULOS.includes(S.nome)) { err.textContent = "Toque no seu nome para continuar."; return; } }
      else {
        const n = clean(S.escrito);
        if (n.length < 2) { err.textContent = "Toque no seu nome na lista ou escreva o seu nome."; return; }
        // nome escrito igual a um da lista: ou é a mesma pessoa (toca na lista) ou é outra (completa o nome)
        const igual = ROTULOS.find(r => chave(r) === chave(n) || chave(partes(r)[0]) === chave(n));
        if (igual) { err.textContent = "Já tem " + partes(igual)[0] + " na lista. Se é você, toque no seu nome. Se é outra pessoa, escreva também o sobrenome."; return; }
        S.nome = n;
      }
      go(S.step + 1);
    };
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: "Quem está votando?" }),
      el("p", { text: "Toque no seu nome. Ele serve só para contar um voto por pessoa e nunca aparece junto do seu voto." }),
      caixa, fora, err,
      el("div", { class: "acoes" }, el("button", { class: "link", type: "button", id: "voltar", onclick: () => go(S.step - 1), text: "Voltar" }),
        el("button", { class: "btn", type: "button", id: "next", text: "Próximo", onclick: avancar }))));
    pintar();
  }

  function bloco(b) {
    const cats = b.cats.map(c => {
      const explica = explicaDe(c);
      const grupo = el("div", { class: "opcoes", role: "radiogroup", "aria-label": c.titulo }, ordemDos(c).map(n => {
        const [nome, comp] = c.par ? [n, ""] : partes(n), detalhe = detalheDe(c, n);
        return el("button", { class: "opcao", type: "button", role: "radio", "aria-checked": String(votoDe(c) === n), "data-cat": c.id, "data-nome": n,
          onclick: () => { S.voto[c.id] = S.voto[c.id] === n ? "" : n; save();
            grupo.querySelectorAll(".opcao").forEach(o => o.setAttribute("aria-checked", String(S.voto[c.id] === o.dataset.nome))); } },
          el("span", { class: "quem" }, el("span", { text: nome }), comp ? el("small", { text: comp }) : null, c.par ? null : completo(n), detalhe ? el("small", { class: "detalhe", text: detalhe }) : null));
      }));
      return el("div", { class: "cat", id: "cat_" + c.id }, el("h3", { class: "cat-titulo", text: c.titulo }), el("span", { class: "hint", text: c.dica }),
        explica ? el("details", { class: "sobre" }, el("summary", { text: "Sobre este prêmio" }), el("p", { text: explica })) : null, grupo);
    });
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: b.titulo }),
      el("p", { class: "indicados-sao", text: "E os indicados são…" }),
      el("p", { text: "Toque em quem você quer que ganhe. Tocar de novo desmarca." }),
      cats,
      el("div", { class: "acoes" }, el("button", { class: "link", type: "button", id: "voltar", onclick: () => go(S.step - 1), text: "Voltar" }),
        el("button", { class: "btn", type: "button", id: "next", onclick: () => go(S.step + 1), text: "Próximo" }))));
  }

  // Personalidade do Ano: um nome só, entre todos os que concorrem (não dá para escrever um nome de fora)
  function personalidade() {
    const explica = clean(PERS.explica), dica = clean(PERS.dica), nota = clean(PERS.nota);
    const dito = el("p", { class: "escolhida", id: "persEscolha", role: "status" });
    const pintar = () => { const v = persDe();
      grupo.querySelectorAll(".pessoa").forEach(o => o.setAttribute("aria-checked", String(o.dataset.nome === v)));
      dito.replaceChildren(...(v ? ["Seu voto: ", el("strong", { text: v })] : ["Você ainda não escolheu ninguém."])); };
    const grupo = el("div", { class: "pessoas", role: "radiogroup", "aria-label": TITULO_PERS }, CANDIDATOS.map(n => { const [nome, comp] = partes(n);
      return el("button", { class: "pessoa", type: "button", role: "radio", "aria-checked": "false", "data-nome": n,
        onclick: () => { S.pers = persDe() === n ? "" : n; save(); pintar(); } }, el("span", { text: nome }), comp ? el("small", { text: comp }) : null, completo(n)); }));
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: TITULO_PERS }),
      el("p", { class: "indicados-sao", text: "Aqui todo mundo concorre junto." }),
      dica ? el("p", { class: "dica", text: dica }) : null,
      explica ? el("details", { class: "sobre" }, el("summary", { text: "Sobre este prêmio" }), el("p", { text: explica })) : null,
      lista(["Os " + FINAL_PERS + " mais votados vão para a final, na noite da festa, com voto no papel.",
        "Quem são os " + FINAL_PERS + ", a família só descobre na festa."]),
      el("p", { text: "Toque em uma pessoa. Tocar de novo desmarca." }),
      grupo, dito,
      nota ? el("p", { class: "nota", text: nota }) : null,
      el("div", { class: "acoes" }, el("button", { class: "link", type: "button", id: "voltar", onclick: () => go(S.step - 1), text: "Voltar" }),
        el("button", { class: "btn", type: "button", id: "next", onclick: () => go(S.step + 1), text: "Próximo" }))));
    pintar();
  }

  function revisao() {
    let total = 0; const vazias = [];
    const linha = (titulo, v) => { if (v) total++; else vazias.push(titulo);
      return el("div", { class: "linha" }, el("b", { text: titulo }), el("i", { "aria-hidden": "true" }), el("span", { class: v ? "" : "vazio", text: v || "em branco" })); };
    const rev = el("div", { class: "programa review" }, BLOCOS.map(b => [el("h4", { text: b.titulo }), b.cats.map(c => linha(c.titulo, votoDe(c)))]),
      TEM_PERS ? [el("h4", { text: "O grande prêmio da noite" }), linha(TITULO_PERS, persDe())] : null);
    const faltam = vazias.length && total ? el("div", { class: "faltam" },
      el("p", { text: (vazias.length === 1 ? "Ficou em branco: " : "Ficaram em branco: ") + juntar(vazias) + ". Se quiser votar, volte. Se não, é só enviar." })) : null;
    const err = el("div", { class: "err", role: "alert" });
    const send = el("button", { class: "btn largo", type: "button", id: "send", text: PREVIA ? "Enviar voto (prévia)" : "Enviar meu voto" });
    send.addEventListener("click", async () => {
      if (total === 0 && !confirm("Você não votou em nenhuma categoria. Enviar mesmo assim?")) return;
      if (total > 0 && vazias.length && !confirm((vazias.length === 1 ? "Uma categoria ficou" : vazias.length + " categorias ficaram") + " em branco. Enviar mesmo assim?")) return;
      if (PREVIA) { S.enviadoEm = Date.now(); save(); return go(pos("fim")); }
      send.disabled = true; send.textContent = "Guardando…"; err.textContent = "";
      if (real && await fechou()) {
        fechada = true; const crono = document.querySelector(".cronometro"); if (crono) crono.remove();
        return aviso("A votação está encerrada", "Seu voto não foi enviado: a votação fechou antes. Os vencedores serão revelados na grande noite.");
      }
      try {
        const corpo = { tipo: "voto", edicao: OSCAR.edicao, v: 2, nome: S.nome, lista: !!S.lista, votos: {}, em: new Date().toISOString() };
        CATS.forEach(c => corpo.votos[c.id] = votoDe(c));
        if (TEM_PERS) corpo.personalidade = persDe();   // campo à parte: "votos" continua só com as categorias dos blocos
        const quem = pessoa(S.nome), antes = pessoa(S.enviadoComo);
        S.vaga = await guardarVoto(await cifrar(corpo), S.vaga || VAGAS[quem]);
        if (antes && antes !== quem && VAGAS[antes] === S.vaga) delete VAGAS[antes];   // o nome foi corrigido: a vaga agora é de quem votou de fato
        VAGAS[quem] = S.vaga; saveVagas();
        S.enviadoComo = S.nome; S.enviadoEm = Date.now(); save(); go(pos("fim"));
      } catch (e) {
        send.disabled = false; send.textContent = "Tentar de novo";
        err.textContent = "Não consegui guardar agora. Seu voto ficou guardado neste celular: confira a internet e toque em Tentar de novo.";
      }
    });
    app.replaceChildren(el("section", { class: "sheet" },
      el("h2", { text: "Confira seu voto" }),
      el("p", { class: "vota-como", id: "quemVota" }, "Votando como ", el("strong", { text: S.nome }),
        el("button", { class: "link", type: "button", id: "naoSouEu", onclick: () => go(pos("quem")), text: "Não sou eu" })),
      el("p", { id: "contagem", text: total ? "Você votou em " + total + " de " + NCATS + " categorias." : "Você ainda não votou em nenhuma categoria." }),
      (S.vaga || VAGAS[pessoa(S.nome)]) && !PREVIA ? el("p", { class: "nota troca", text: "Este celular já enviou um voto de " + S.nome + ". Enviar de novo troca o voto anterior." }) : null,
      faltam, rev, sigilo("Voto secreto", "Ninguém vai saber em quem você votou.", true),
      el("div", { class: "acoes" }, el("button", { class: "link", type: "button", id: "voltar", onclick: () => go(S.step - 1), text: "Voltar" }), send), err));
  }

  function fim() {
    const link = CFG.link || (location.origin + location.pathname);
    const convite = "🏆 Já votei no Oscar da Família 2026! Vote você também: é rapidinho e o voto é secreto.\n" + link;
    app.replaceChildren(el("section", { class: "sheet fim" }, envelope(),
      el("h2", { text: PREVIA ? "Fim da prévia" : "Voto registrado" }),
      el("p", { text: PREVIA ? "É assim que a família vai votar quando a votação abrir." : "Pronto, " + S.nome + ". Seu voto está no envelope e só abre na grande noite." }),
      sigilo("Voto secreto", "Ninguém vai saber em quem você votou.", true),
      el("p", { class: "nota", text: "Mudou de ideia? Dá para mudar o voto enquanto a votação estiver aberta: vale o último." }),
      el("div", { class: "acoes so" }, el("button", { class: "link ouro", type: "button", id: "mudar", onclick: () => go(pos("rev")), text: PREVIA ? "Voltar ao voto" : "Mudar meu voto" })),
      PREVIA || TESTE ? null : el("div", { class: "acoes so" }, el("a", { class: "link ouro", id: "convidar", target: "_blank", rel: "noopener",
        href: "https://wa.me/?text=" + encodeURIComponent(convite), text: "Chamar a família para votar" })),
      el("div", { class: "acoes so" }, el("button", { class: "link", type: "button", id: "reset", text: "Outra pessoa vai votar neste celular",
        onclick: () => { if (confirm("Começar o voto de outra pessoa neste celular? O voto de " + S.nome + " já está guardado.")) { S = novo(); save(); render(); window.scrollTo(0, 0); } } }))));
  }

  // prazo: quando acaba, a página para de aceitar votos (a versão de teste e a prévia continuam)
  cronometro("Votação aberta", real ? () => { fechada = true; terminou(); } : null);
  render();
}
const terminou = () => aviso("A votação terminou", "O prazo acabou " + (PRAZO ? dataDoPrazo(PRAZO).replace(/^[^,]+, /, "em ") : "") + ". Obrigado por votar! Os vencedores serão revelados na grande noite.");

/* ---------- o que mostrar ---------- */
if (PREVIA || TESTE) votacao();
else if (OSCAR.fase === "votacao") {
  if (!CATS.length) aviso("A votação abre em breve", "Os indicados ainda estão sendo definidos. Volte neste mesmo link.");
  else if (PRAZO && Date.now() >= PRAZO) terminou();
  else votacao();
}
else if (OSCAR.fase === "indicacoes" || OSCAR.fase === "encerrado") aviso("A votação abre em breve", "A Academia está terminando de escolher os indicados. Volte neste mesmo link.");
else aviso("A votação está encerrada", "Obrigado por votar. Os vencedores serão revelados na grande noite.");
})();
