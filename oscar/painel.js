/* Painel do organizador do Oscar da Família 2026.
   Abre com o código do link secreto (#código). O código destrava a chave do painel (painel-chave.js),
   que lê os envios no formato o2. Envios antigos (o1) só a contagem do Claude abre.
   Sigilo: mostra quem já enviou/votou, nunca quem indicou quem nem o voto de cada um; placar só depois que a fase fecha; votação aberta: prévia em lotes de 5 votos (pedido do Eduardo, 22/dez). */
(() => {
"use strict";
// celulares antigos (iOS < 14, Chrome < 86) não têm replaceChildren: sem isto a página fica em branco
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...nos) { while (this.lastChild) this.removeChild(this.lastChild); this.append(...nos); };
const OSCAR = window.OSCAR, CHAVE = window.PAINEL_CHAVE;
const FB = { apiKey: "AIzaSyAbsbYtIctQv0Phy0EX5CMz5HAqDNWhc3E", projectId: "amigo-secreto-6c3a4" };
const DOC_BASE = window.OSCAR_DOC_BASE || "https://firestore.googleapis.com/v1/projects/" + FB.projectId + "/databases/(default)/documents/c/";
const GUARDA = "oscar26-painel-codigo";
const app = document.getElementById("app");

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
const semAcento = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
// palavras que só o acento separa na lista da família ("Vô" e "Vó") ficam com o acento; sem isto viravam a mesma pessoa
const porBase = {}; Object.values(OSCAR.turmas || {}).flatMap(t => t.nomes || []).flatMap(n => String(n).normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u)).filter(Boolean).forEach(w => (porBase[semAcento(w)] = porBase[semAcento(w)] || new Set()).add(w));
const soAcento = new Set(Object.values(porBase).filter(x => x.size > 1).flatMap(x => [...x]));
const norm = s => clean(s).normalize("NFC").toLowerCase().split(/([^\p{L}\p{N}&]+)/u).map(w => soAcento.has(w) ? w : semAcento(w)).join("").replace(/[^\p{L}\p{N}& ]+/gu, " ").replace(/\s+/g, " ").trim();
const maius = s => (s.match(/\p{Lu}/gu) || []).length;
const juntar = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " e " + xs[xs.length - 1];
const hora = t => new Date(t).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
// fichas novas guardam uma lista por categoria; as antigas, um texto só
const valores = v => (Array.isArray(v) ? v : [v]).map(clean).filter(Boolean);
const maxDe = c => c.escolhas || OSCAR.escolhas || 1;
const finalistasDe = c => c.finalistas || OSCAR.finalistas || 3;
// "Ana e Pedro" e "Pedro e Ana" são o mesmo par
const chaveDe = (nome, par) => par ? clean(nome).split(/\s+e\s+|\s*[&\/,+]\s*/i).map(norm).filter(Boolean).sort().join(" & ") : norm(nome);
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const B32 = "abcdefghijklmnopqrstuvwxyz234567";
function deBase32(s) {
  s = String(s || "").toLowerCase().replace(/[^a-z2-7]/g, "");
  const out = []; let bits = 0, val = 0;
  for (const ch of s) { val = (val << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
async function hashHex(s) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
  return Array.from(h, b => b.toString(16).padStart(2, "0")).join("");
}
async function ler(id) {
  const r = await fetch(DOC_BASE + id + "?key=" + encodeURIComponent(FB.apiKey), { cache: "no-store" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("HTTP " + r.status);
  const j = await r.json();
  return { x: (j.fields && j.fields.x && j.fields.x.stringValue) || "", t: +((j.fields && j.fields.t && j.fields.t.integerValue) || 0) };
}

/* ---------- chave ---------- */
let PK = null;
async function destrancar(codigo) {
  const raw = deBase32(codigo);
  if (raw.length !== 16) throw new Error("código incompleto");
  const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const jwk = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(CHAVE.iv) }, k, deB64(CHAVE.ct))));
  PK = await crypto.subtle.importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"]);
}
async function abrir(x) {
  const p = String(x).split(".");
  if (p[0] !== "o2") return { antigo: true };
  const raw = new Uint8Array(await crypto.subtle.decrypt({ name: "RSA-OAEP" }, PK, deB64(p[2])));
  const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(p[3]) }, k, deB64(p[4]))));
}

/* ---------- leitura ---------- */
const prefixo = teste => teste ? "oscar26teste" + (OSCAR.rodadaTeste > 1 ? "r" + OSCAR.rodadaTeste : "") : "oscar26"; // rodada atual dos testes
async function lerIndicacoes(teste) {
  return Promise.all(OSCAR.academicos.map(async nome => {
    const d = await ler(prefixo(teste) + "ind" + (await hashHex("oscar26|ind|" + nome)).slice(0, 30));
    if (!d) return { nome };
    if (d.t < (Date.parse(OSCAR.valeDesde || "") || 0)) return { nome, zerada: true }; // enviada antes do recomeço: não conta
    try { const f = await abrir(d.x); return { nome, t: d.t, antigo: !!f.antigo, f: f.antigo ? null : f }; }
    catch (e) { return { nome, t: d.t, erro: true }; }
  }));
}
async function lerVotos(teste) {
  const id = n => prefixo(teste) + (teste ? "-tvoto-" : "-votacao-") + "vaga-" + String(n).padStart(4, "0");
  const votos = []; const LOTE = 15;
  for (let ini = 1; ini < 5000; ini += LOTE) {
    const lote = await Promise.all(Array.from({ length: LOTE }, (_, i) => ler(id(ini + i)).catch(() => null)));
    if (!lote.some(Boolean)) break;
    for (const d of lote) if (d) { try { const v = await abrir(d.x); votos.push(Object.assign({ t: d.t }, v)); } catch (e) { votos.push({ t: d.t, erro: true }); } }
  }
  return votos;
}
// junta grafias parecidas (sem acento, maiúsculas, espaços; pares em qualquer ordem) e escolhe a grafia mais usada.
// Cada pessoa conta uma vez por nome.
function apurar(itens, par) {
  const g = {};
  itens.forEach(({ quem, nome, prato }) => {
    const k = chaveDe(nome, par); if (!k) return;
    const x = g[k] = g[k] || { grafias: {}, quem: [], pratos: {} };
    if (x.quem.includes(quem)) return;
    const gr = clean(nome); x.grafias[gr] = (x.grafias[gr] || 0) + 1; x.quem.push(quem);
    if (clean(prato)) x.pratos[quem] = clean(prato);
  });
  return Object.values(g).map(v => ({ nome: Object.entries(v.grafias).sort((a, b) => b[1] - a[1] || maius(b[0]) - maius(a[0]))[0][0], n: v.quem.length, quem: v.quem, pratos: v.pratos }))
    .sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome, "pt-BR"));
}
// os N mais citados viram finalistas; quem empata na linha de corte fica marcado para o Eduardo decidir
function marcarFinalistas(r, N) {
  if (!r.length) return r;
  const corte = r[Math.min(N, r.length) - 1].n, acima = r.filter(x => x.n > corte).length, noCorte = r.filter(x => x.n === corte).length;
  const empate = acima + noCorte > N;
  r.forEach(x => { x.final = x.n > corte || (x.n === corte && !empate); x.empate = empate && x.n === corte; });
  return r;
}

/* ---------- telas ---------- */
const S = { aba: "indicacoes", teste: false };
function pedirCodigo(erro) {
  const inp = el("input", { type: "text", id: "codigo", autocomplete: "off", autocapitalize: "none", spellcheck: "false", placeholder: "Código do painel" });
  const lembrar = el("input", { type: "checkbox", id: "lembrar", checked: "" });
  const ir = async () => {
    try { await destrancar(inp.value); if (lembrar.checked) try { localStorage.setItem(GUARDA, clean(inp.value)); } catch (e) {} painel(); }
    catch (e) { pedirCodigo("Esse código não abriu o painel. Confira se copiou inteiro."); }
  };
  app.replaceChildren(el("section", { class: "sheet codigo" },
    el("h2", { text: "Painel do organizador" }),
    el("p", { text: "Abra pelo link secreto que você recebeu ou digite o código dele aqui." }),
    inp,
    erro ? el("div", { class: "err", role: "alert", text: erro }) : null,
    el("label", { class: "nota", style: "display:flex;gap:8px;align-items:center;margin-top:12px" }, lembrar, "Lembrar neste aparelho"),
    el("div", { class: "acoes so" }, el("button", { class: "btn largo", type: "button", id: "abrir", onclick: ir, text: "Abrir painel" }))));
}

function painel() {
  const conteudo = el("div", { id: "conteudo" }, el("p", { class: "carregando", text: "Carregando..." }));
  const aba = (id, txt) => el("button", { type: "button", "aria-pressed": String(S.aba === id), onclick: () => { S.aba = id; painel(); }, text: txt });
  app.replaceChildren(el("section", { class: "sheet" },
    el("div", { class: "abas", role: "group", "aria-label": "Ver" }, aba("indicacoes", "Indicações"), aba("votacao", "Votação")),
    el("div", { class: "barra" },
      el("label", {}, el("input", { type: "checkbox", id: "teste", checked: S.teste ? "" : null, onchange: e => { S.teste = e.target.checked; painel(); } }), "Mostrar só os testes"),
      el("button", { class: "link ouro", type: "button", id: "atualizar", onclick: painel, text: "Atualizar" })),
    S.teste ? el("p", { class: "previa", text: "Você está vendo as respostas de teste (?teste=1). Elas não contam." }) : null,
    conteudo));
  (S.aba === "indicacoes" ? telaIndicacoes(conteudo) : telaVotacao(conteudo))
    .catch(e => conteudo.replaceChildren(el("div", { class: "err", role: "alert", text: "Não consegui ler o banco agora (" + e.message + "). Confira a internet e toque em Atualizar." })));
}

// Sigilo (pedido do Eduardo, 16/dez): ninguém sabe quem indicou quem nem em quem cada um votou, nem o organizador.
// Por isso o painel não mostra a ficha de ninguém e o placar só abre quando a fase termina: se abrisse durante,
// daria para deduzir o voto de cada um pela ordem dos envios. Os testes (?teste=1) aparecem na hora.
const indicacoesAbertas = () => OSCAR.fase === "indicacoes" && !(OSCAR.prazo && Date.now() >= Date.parse(OSCAR.prazo));
const votacaoAberta = () => OSCAR.fase === "votacao";
const LOTE = 5;
const travado = (titulo, texto) => el("div", { class: "trava" }, el("strong", { text: titulo }), el("p", { text: texto }));

async function telaIndicacoes(box) {
  const fichas = await lerIndicacoes(S.teste);
  const ok = fichas.filter(f => f.f), cats = OSCAR.blocos.flatMap(b => b.cats);
  const linhaStatus = f => el("li", {},
    el("span", { text: f.nome }),
    f.f ? el("span", { class: "q ok", text: "enviou " + hora(f.t) + " · " + cats.filter(c => valores((f.f.resp || {})[c.id]).length).length + " de " + cats.length + " categorias" })
      : f.antigo ? el("span", { class: "q velha", text: "enviou antes do painel: peça para reenviar pelo link" })
      : f.erro ? el("span", { class: "q velha", text: "ficha ilegível" })
      : f.zerada ? el("span", { class: "q", text: "ainda não enviou (a ficha antiga foi zerada)" })
      : el("span", { class: "q", text: "ainda não enviou" }));
  const partes = [
    el("h2", { text: ok.length + " de " + OSCAR.academicos.length + " acadêmicos enviaram" }),
    el("ul", { class: "status" }, fichas.map(linhaStatus)),
  ];
  if (!S.teste && indicacoesAbertas()) {
    partes.push(travado("O placar abre quando as indicações terminarem",
      (OSCAR.prazo ? "Ou seja, no fim do prazo. " : "Quando todos tiverem enviado, peça para encerrar as indicações. ") +
      "Até lá, nem você vê o que cada um indicou: se o placar fosse abrindo, daria para descobrir a indicação de cada acadêmico pela ordem dos envios."));
    return box.replaceChildren(...partes);
  }
  partes.push(el("p", { class: "nota", style: "text-align:left", text: "Em cada categoria, os mais citados viram finalistas (quantos, aparece ao lado do nome da categoria). Se houver empate na linha de corte, ele aparece marcado: aí a decisão é sua. Quem indicou quem não aparece em lugar nenhum." }));
  OSCAR.blocos.forEach(b => {
    partes.push(el("h3", { text: b.titulo, style: "margin-top:26px" }));
    b.cats.forEach(c => {
      const N = finalistasDe(c);
      const r = marcarFinalistas(apurar(ok.flatMap(f => valores((f.f.resp || {})[c.id]).map(n => ({ quem: f.nome, nome: n, prato: ((f.f.extra || {})[c.id] || {})[n] }))), c.par), N);
      const pratos = x => [...new Set(Object.values(x.pratos))].sort((a, b) => a.localeCompare(b, "pt-BR"));
      partes.push(el("div", { class: "cat-p" }, el("h4", {}, c.titulo, el("small", { class: "qtd", text: N + " finalistas" })),
        el("div", { class: "placar" }, r.length ? r.map(x => el("div", { class: "linha" + (x.final ? " finalista" : "") + (x.empate ? " no-corte" : "") },
          el("span", { class: "nome" }, x.nome, x.final ? el("span", { class: "selo", text: "finalista" }) : null, x.empate ? el("span", { class: "empate", text: "empate no corte" }) : null),
          el("span", { class: "n", text: x.n + (x.n === 1 ? " indicação" : " indicações") }),
          pratos(x).length ? el("span", { class: "por", text: (c.prato === true ? "Pratos citados: " : "Especialidades citadas: ") + juntar(pratos(x)) }) : null))
          : el("p", { class: "vazio", text: "Ninguém indicado." }))));
    });
  });
  // os porquês aparecem sem o nome de quem escreveu, em ordem alfabética
  const pqs = ok.map(f => clean(f.f.porque)).filter(Boolean).sort((a, b) => a.localeCompare(b, "pt-BR"));
  if (pqs.length) partes.push(el("h3", { text: "Porquês da Academia", style: "margin-top:26px" }),
    el("p", { class: "nota", style: "text-align:left;margin-top:0", text: "Sem o nome de quem escreveu." }),
    el("ul", { class: "porques" }, pqs.map(t => el("li", { text: t }))));
  box.replaceChildren(...partes);
}

async function telaVotacao(box) {
  const votos = (await lerVotos(S.teste)).filter(v => !v.erro && !v.antigo);
  const porPessoa = {};
  votos.forEach(v => { const k = norm(v.nome); if (!k) return; if (!porPessoa[k] || porPessoa[k].t < v.t) porPessoa[k] = v; });
  const validos = Object.values(porPessoa);
  if (!validos.length) {
    box.replaceChildren(el("h2", { text: "Votação" }),
      el("p", { text: OSCAR.fase === "votacao" ? "Ninguém votou ainda." : "A votação ainda não abriu. Quando você mandar os indicados, ela abre no mesmo link." }));
    return;
  }
  const partes = [
    el("h2", { text: validos.length + (validos.length === 1 ? " pessoa votou" : " pessoas votaram") }),
    el("p", { class: "nota", style: "text-align:left", text: "Votaram: " + juntar(validos.map(v => clean(v.nome)).sort((a, b) => a.localeCompare(b, "pt-BR"))) + ". Se a mesma pessoa votou duas vezes, vale o último voto. O voto de cada um é secreto: aqui aparecem só os totais." }),
  ];
  // Prévia com a votação aberta (pedido do Eduardo, 22/dez): anda em lotes de 5 votos, contados na ordem em que
  // chegaram. Assim uma mudança na prévia nunca aponta o voto de uma pessoa só. Quem troca o voto vai para o fim da fila.
  let base = validos;
  if (!S.teste && votacaoAberta()) {
    const emOrdem = validos.slice().sort((a, b) => a.t - b.t), k = Math.floor(emOrdem.length / LOTE) * LOTE;
    if (!k) {
      partes.push(travado("A primeira prévia aparece com " + LOTE + " votos",
        "A prévia anda de " + LOTE + " em " + LOTE + " votos: se mudasse a cada voto, daria para descobrir o voto de cada pessoa pela ordem em que votaram."));
      return box.replaceChildren(...partes);
    }
    base = emOrdem.slice(0, k);
    partes.push(travado("Prévia com os " + k + " primeiros votos",
      "Conta os votos que chegaram até " + hora(base[k - 1].t) + ". A próxima prévia vem quando chegarem " + (k + LOTE) + " votos. Ela anda de " + LOTE + " em " + LOTE + " para ninguém descobrir o voto de uma pessoa pela ordem em que votaram. Quem trocou o voto depois conta na posição do voto novo."));
  }
  const categoria = (titulo, r) => {
    const tot = r.reduce((a, x) => a + x.n, 0), empate = r[1] && r[0].n === r[1].n;
    return el("div", { class: "cat-p" },
      el("h4", {}, titulo, empate ? el("span", { class: "empate", text: "empate" }) : null),
      el("div", { class: "placar" }, r.length ? r.map(x => el("div", { class: "linha" },
        el("span", { class: "nome", text: x.nome }), el("span", { class: "n", text: x.n + (x.n === 1 ? " voto" : " votos") }),
        el("span", { class: "barrinha" }, el("i", { style: "width:" + Math.round(100 * x.n / tot) + "%" }))))
        : el("p", { class: "vazio", text: "Sem votos ainda." })));
  };
  OSCAR.blocos.forEach(b => {
    partes.push(el("h3", { text: b.titulo, style: "margin-top:26px" }));
    b.cats.forEach(c => partes.push(categoria(c.titulo, apurar(base.map(v => ({ quem: v.nome, nome: (v.votos || {})[c.id] }))))));
  });
  // Personalidade do Ano (primeira fase): os 4 mais votados vão para a final no papel. Só aqui, para o Eduardo.
  if (base.some(v => "personalidade" in v)) {
    partes.push(el("h3", { text: "Personalidade do Ano", style: "margin-top:26px" }),
      el("p", { class: "nota", style: "text-align:left;margin-top:0", text: "Os 4 mais votados vão para a final no papel. Para a família, quem são os 4 é surpresa até a festa." }),
      categoria("Personalidade do Ano", apurar(base.map(v => ({ quem: v.nome, nome: v.personalidade })))));
  }
  box.replaceChildren(...partes);
}

/* ---------- início ---------- */
window.addEventListener("hashchange", () => location.reload()); // link com outro código colado na mesma aba
(async () => {
  const doLink = clean(decodeURIComponent((location.hash || "").slice(1)));
  let guardado = ""; try { guardado = localStorage.getItem(GUARDA) || ""; } catch (e) {}
  for (const c of [doLink, guardado].filter(Boolean)) {
    try { await destrancar(c); if (c === doLink) try { localStorage.setItem(GUARDA, c); } catch (e) {} return painel(); } catch (e) {}
  }
  pedirCodigo(doLink ? "Esse link não abriu o painel. Confira se ele veio inteiro." : "");
})();
})();
