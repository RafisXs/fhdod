/* Área restrita: gerente, administrador de setor e visualizador. */
var ME = null, TAB = "res", F = { p: "30", s: "", t: "", u: "" }, DATA = [], LOADERR = null, UPDT = null, CT = { st: "pendente", s: "" }, QS = "";
var STL = { pendente: "Pendente", contatado: "Contatado", resolvido: "Resolvido" };
function $(i) { return document.getElementById(i); }
function isG() { return ME && ME.papel === "gerente"; }            // gerente: mexe em tudo
function isV() { return ME && ME.papel === "visualizador"; }       // visualizador: só consulta
function all() { return ME && !ME.setor_id; }                       // vê todos os setores (gerente ou visualizador sem setor)
function mySet() { return all() ? S : S.filter(function (s) { return s.id === ME.setor_id; }); }
function papelTxt(u) {
  if (u.papel === "gerente") return "Gerente (todos os setores)";
  if (u.papel === "admin") return "Administrador do setor: " + sname(u.setor_id);
  return "Visualizador (somente leitura): " + (u.setor_id ? sname(u.setor_id) : "todos os setores");
}
function fmt1(x) { return Metrics.number(x).toFixed(1).replace(".", ","); }
function fmtd(k) { return new Date(k).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }); }
function fmtData(s) { var p = String(s).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
function pct(a, b) { return Metrics.percent(a, b); }
function cnt(rows, fn) { var c = Object.create(null); rows.forEach(function (r) { var k = fn(r); if (Array.isArray(k)) Array.from(new Set(k)).forEach(function (x) { c[x] = (c[x] || 0) + 1; }); else c[k] = (c[k] || 0) + 1; }); return c; }
function sel(id, l, opts, v) { return '<div><label for="' + id + '">' + l + '</label><select id="' + id + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select></div>"; }
function hb(o, total, order) {
  var keys = order || Object.keys(o).sort(function (a, b) { return o[b] - o[a]; });
  var mx = Math.max.apply(null, keys.map(function (k) { return Math.max(0, Metrics.number(o[k])); }).concat([1]));
  return keys.map(function (k) { var v = Metrics.number(o[k]); return '<div class="hb"><span>' + esc(k) + '</span><span class="tr"><i style="width:' + Math.round(100 * v / mx) + '%"></i></span><b>' + v + (total ? " (" + pct(v, total) + "%)" : "") + "</b></div>"; }).join("") || '<p class="mut">Sem dados.</p>';
}
function npsOf(r) { var a = r.filter(function (x) { return Metrics.valid(x.nps) && +x.nps >= 0 && +x.nps <= 10; }); return a.length ? pct(a.filter(function (x) { return +x.nps >= 9; }).length - a.filter(function (x) { return +x.nps <= 6; }).length, a.length) : 0; }
function avgOf(r) { return Metrics.average(r.map(function (x) { return x.nota_media; }).filter(function (x) { return Metrics.valid(x) && +x >= 1 && +x <= 5; })); }
function satOf(r) { var values = []; r.forEach(function (x) { (Array.isArray(x.ns) ? x.ns : []).forEach(function (v) { if (Metrics.valid(v) && +v >= 1 && +v <= 5) values.push(+v); }); }); return pct(values.filter(function (v) { return v >= 4; }).length, values.length); }
function top1(rows, key) { var c = cnt(rows, function (r) { return r[key].filter(function (x) { return !none(x); }); }); var k = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0]; return k ? k + " (" + c[k] + ")" : "-"; }

function filt(prev) {
  var N = F.p === "all" ? 0 : +F.p; if (prev && !N) return [];
  var now = Date.now(), hi = prev ? now - N * 864e5 : Infinity, lo = prev ? now - 2 * N * 864e5 : (N ? now - N * 864e5 : 0);
  return DATA.filter(function (r) { var t = new Date(r.criado_em).getTime(); return t >= lo && t < hi && (!F.s || r.setor === F.s) && (!F.t || r.turno === F.t) && (!F.u || r.tipo_atendimento === F.u); });
}
function dl(c, p, dec, suf) {
  if (F.p === "all") return "todo o período";
  if (p == null || c == null) return "sem dados no período anterior";
  var d = c - p; if (Math.abs(d) < (dec ? 0.05 : 0.5)) return "= igual ao período anterior";
  return (d > 0 ? "▲ +" : "▼ −") + (dec ? fmt1(Math.abs(d)) : Math.round(Math.abs(d))) + (suf || "") + " em relação ao período anterior";
}
function series(rows) {
  if (!rows.length) return "";
  var daily = (F.p === "7" || F.p === "30"), step = daily ? 1 : 7;
  function day(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function key(d) { var x = day(d); if (!daily) x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); }
  var c = {}, mn = Infinity, mxk = 0;
  rows.forEach(function (r) { var k = key(r.criado_em); c[k] = (c[k] || 0) + 1; if (k < mn) mn = k; if (k > mxk) mxk = k; });
  var start = mn;
  if (daily) { var s0 = day(Date.now()); s0.setDate(s0.getDate() - +F.p); start = s0.getTime(); mxk = day(Date.now()).getTime(); }
  var ks = []; for (var t = start; t <= mxk;) { ks.push(t); var d = new Date(t); d.setDate(d.getDate() + step); t = d.getTime(); }
  var mx = Math.max.apply(null, ks.map(function (k) { return c[k] || 0; }).concat([1])), bw = 550 / ks.length, width = Math.min(36, bw * 0.7);
  var bars = ks.map(function (k, i) { var v = c[k] || 0, h = 100 * v / mx, x = 35 + i * bw + (bw - width) / 2; return '<rect x="' + x.toFixed(1) + '" y="' + (120 - h).toFixed(1) + '" width="' + width.toFixed(2) + '" height="' + h.toFixed(1) + '" rx="3"><title>' + (daily ? "" : "Semana de ") + fmtd(k) + ": " + v + " avaliações</title></rect>" + (v && ks.length <= 32 ? '<text x="' + (x + width / 2).toFixed(1) + '" y="' + (114 - h).toFixed(1) + '" text-anchor="middle" font-size="11">' + v + '</text>' : ''); }).join("");
  var l1 = fmtd(ks[0]), l2 = fmtd(ks[ks.length - 1]);
  return '<svg class="sv" viewBox="0 0 600 155" role="img" aria-label="Avaliações por ' + (daily ? "dia" : "semana") + ", de " + l1 + " a " + l2 + ", máximo " + mx + '"><line x1="35" y1="20" x2="585" y2="20" stroke="currentColor" opacity=".15"/><text x="28" y="24" font-size="11" text-anchor="end">' + mx + '</text><text x="28" y="124" font-size="11" text-anchor="end">0</text>' + bars + '<line x1="35" y1="120" x2="585" y2="120" stroke="currentColor" opacity=".3"/><text x="35" y="145" font-size="12">' + l1 + '</text><text x="585" y="145" font-size="12" text-anchor="end">' + l2 + '</text></svg><p class="chart-caption">Quantidade de avaliações por ' + (daily ? 'dia' : 'semana') + ' · Total no período: ' + rows.length + '</p>';
}
function kpi(l, v, s) { return UI.metric(l, v, s); }

function body(rows) {
  if (!rows.length) return '<div class="note">' + (LOADERR ? esc(LOADERR.message) : (DATA.length ? "Nenhuma avaliação com estes filtros." : "Ainda não há avaliações para mostrar.")) + "</div>";
  var pr = filt(true), n = rows.length, nps = npsOf(rows), av = avgOf(rows), sat = satOf(rows);
  var ab = rows.filter(function (x) { return x.abaixo_media; }).length, pend = rows.filter(function (x) { return x.telefone && x.contato_status === "pendente"; }).length;
  var det = rows.filter(function (x) { return x.nps <= 6; }).length, neu = rows.filter(function (x) { return x.nps === 7 || x.nps === 8; }).length, pro = rows.filter(function (x) { return x.nps >= 9; }).length;
  var cn = cnt(rows, function (x) { return x.nps; }), mxn = Math.max.apply(null, Object.keys(cn).map(function (k) { return cn[k]; }).concat([1]));
  var hist = ""; for (var i = 0; i <= 10; i++) { var v = cn[i] || 0; hist += '<div class="hc" title="Nota ' + i + ': ' + v + ' avaliações"><span>' + v + '</span><div class="hist-track"><i style="height:' + (100 * v / mxn) + '%;background:' + (i <= 6 ? '#c64545' : i <= 8 ? '#bf8a19' : '#23845b') + '"></i></div><em>' + i + "</em></div>"; }
  var ids = S.map(function (s) { return s.id; }).filter(function (id) { return rows.some(function (r) { return r.setor === id; }); });
  ids.sort(function (a, b) { return (avgOf(rows.filter(function (x) { return x.setor === a; })) || 9) - (avgOf(rows.filter(function (x) { return x.setor === b; })) || 9); });
  var trs = ids.map(function (id) { var r = rows.filter(function (x) { return x.setor === id; }), a = avgOf(r); return "<tr><td>" + esc(sname(id)) + (a != null && a < 3 ? '<span class="bdg">Atenção</span>' : "") + "</td><td>" + r.length + "</td><td>" + (a == null ? "-" : fmt1(a) + '/5<span class="tr mini"><i style="width:' + Math.round(a / 5 * 100) + '%"></i></span>') + "</td><td>" + npsOf(r) + "</td><td>" + (satOf(r) == null ? "-" : satOf(r) + "%") + "</td><td>" + r.filter(function (x) { return x.abaixo_media; }).length + "</td><td>" + esc(top1(r, "pos")) + "</td><td>" + esc(top1(r, "neg")) + "</td></tr>"; }).join("");
  var semM = rows.filter(function (x) { return x.neg.some(none); }).length;
  return '<div class="kpis">' + kpi("Avaliações", n, dl(n, pr.length || null, 0)) + kpi("Nota média", av == null ? "-" : fmt1(av) + "/5", dl(av, avgOf(pr), 1)) + kpi("NPS", nps, dl(nps, npsOf(pr), 0)) + kpi("Satisfeitos", sat == null ? "-" : sat + "%", dl(sat, satOf(pr), 0, " p.p.")) + kpi("Abaixo da média", ab + " (" + pct(ab, n) + "%)", isV() ? "notas baixas no período" : "contatos pendentes: " + pend) + "</div>" +
    '<div class="pn"><section class="pnl w2"><h3>Avaliações ao longo do tempo</h3>' + series(rows) + "</section>" +
    '<section class="pnl"><h3>Recomendação (0 a 10)</h3><div class="hist" role="img" aria-label="Distribuição das notas de recomendação">' + hist + '</div><div class="stk" aria-hidden="true"><i style="width:' + pct(det, n) + '%;background:hsl(0,70%,50%)"></i><i style="width:' + pct(neu, n) + '%;background:hsl(50,80%,50%)"></i><i style="width:' + pct(pro, n) + '%;background:hsl(125,60%,42%)"></i></div><div class="lg"><span><i style="background:hsl(0,70%,50%)"></i>Detratores (0-6): ' + pct(det, n) + '%</span><span><i style="background:hsl(50,80%,50%)"></i>Neutros (7-8): ' + pct(neu, n) + '%</span><span><i style="background:hsl(125,60%,42%)"></i>Promotores (9-10): ' + pct(pro, n) + "%</span></div></section>" +
    '<section class="pnl"><h3>Perfil dos respondentes</h3><h4>Tipo de atendimento</h4>' + hb(cnt(rows, function (x) { return x.tipo_atendimento; }), n, ["SUS", "Plano de Saúde", "Particular"]) + "<h4>Turno</h4>" + hb(cnt(rows, function (x) { return x.turno; }), n, ["Dia", "Noite"]) + "<h4>Respondente</h4>" + hb(cnt(rows, function (x) { return x.respondente; }), n, ["Paciente", "Familiar"]) + "</section>" +
    '<section class="pnl"><h3>Aspectos positivos</h3>' + hb(cnt(rows, function (x) { return x.pos; }), n) + "</section>" +
    '<section class="pnl"><h3>Oportunidades de melhoria</h3>' + hb(cnt(rows, function (x) { return x.neg.filter(function (y) { return !none(y); }); }), n) + '<p class="mut" style="margin:8px 0 0">Responderam "Nada a melhorar": ' + semM + " (" + pct(semM, n) + "%)</p></section>" +
    '<section class="pnl w2"><h3>Resultado por setor</h3><div class="tbl-wrap"><table class="tbl"><caption class="sr">Resultado por setor</caption><thead><tr><th>Setor</th><th>Resp.</th><th>Nota</th><th>NPS</th><th>Satisf.</th><th>Abaixo da média</th><th>Mais elogiado</th><th>Mais a melhorar</th></tr></thead><tbody>' + trs + '</tbody></table></div><p class="mut" style="margin:8px 0 0">Ordenado da menor para a maior nota. "Atenção" aparece nos setores com nota média abaixo de 3.</p></section></div>';
}

function falhou(e) { if (e.codigo === "TROCAR_SENHA") { if (ME) ME.trocar_senha = true; viewSenha(); return true; } if (e.status === 401) { pararVivo(); ME = null; DATA = []; UPDT = null; loginView("Sessão expirada. Entre novamente."); return true; } return false; }
var DATA_REQUEST = 0;
function loadData(cb) {
  var request = ++DATA_REQUEST, me = ME;
  var rows = [];
  function page(antes) {
    if (request !== DATA_REQUEST || ME !== me) return Promise.resolve(false);
    return api("GET", "/api/admin/avaliacoes/paginas" + (antes ? "?antes=" + antes : "")).then(function (j) {
      if (request !== DATA_REQUEST || ME !== me) return false;
      j.itens.forEach(function (row) { rows.push(row); });
      return j.proxima ? page(j.proxima) : true;
    });
  }
  return page(null).then(function (complete) { if (!complete || request !== DATA_REQUEST || ME !== me) return; DATA = rows; LOADERR = null; UPDT = new Date(); cb(); })
    .catch(function (e) { if (request !== DATA_REQUEST || ME !== me || falhou(e)) return; DATA = []; LOADERR = e; UPDT = new Date(); cb(); });
}
function updBadge() { var n = DATA.filter(function (r) { return r.telefone && r.contato_status === "pendente"; }).length, b = $("t-ctt"), label = b && b.querySelector("span"); if (label) label.textContent = "Contatos" + (n ? " (" + n + ")" : ""); }

/* ---------- Login e estrutura ---------- */
function boot() {
  api("GET", "/api/me").then(function (me) { entrou(me); })
    .catch(function (e) { if (e.status === 401) loginView(); else erroTela(e); });
}
function erroTela(e) { draw('<h1>Não foi possível abrir</h1><div class="note">' + esc(e.message) + (e.dica ? "<br>" + esc(e.dica) : "") + '</div><button class="cta" id="rt">Tentar de novo</button>'); $("rt").onclick = boot; }
function carregarSetores() { return api("GET", "/api/admin/setores").then(function (l) { S = l; }); }
function setOpts(includeInactive) { return S.filter(function (s) { return includeInactive || s.ativo !== false; }).map(function (s) { return [s.id, s.nome + (s.ativo === false ? " (desativado)" : "")]; }); }
function entrou(me) {
  ME = me; DATA = []; UPDT = null; TAB = "res"; CT = { st: "pendente", s: "" }; VIVOCOUNT = null;
  if (me.trocar_senha) { viewSenha(); return; }
  carregarSetores().then(function () { F.s = all() ? "" : ME.setor_id; shell(); }).catch(function (e) { if (!falhou(e)) erroTela(e); });
}

function loginView(aviso) {
  pararVivo(); QDIRTY = false; QBUSY = false;
  draw('<div class="entrada"><section class="lg-card" aria-labelledby="lt"><h1 id="lt">Entrar na área restrita</h1><p class="mut lg-sub">Informe o e-mail e a senha cadastrados pela gestão.</p><form id="f" novalidate>' +
    fld("em", "E-mail", "email", 'autocomplete="username" autocapitalize="none" spellcheck="false" required') + fld("pw", "Senha", "password", 'autocomplete="current-password" required') +
    '<p class="caps" id="caps" role="status" hidden>Caps Lock está ligado.</p><label class="sh"><input type="checkbox" id="sp"> Mostrar senha</label><p class="err" id="er" role="alert">' + esc(aviso || "") + '</p><button class="cta" id="go" type="submit">Entrar</button></form>' +
    '<p class="mut lg-help">Esqueceu a senha? Peça ao gerente do hospital para definir uma nova na aba Equipe.</p></section>' +
    '<aside class="lg-info" aria-label="Sobre a área restrita"><p class="lg-eyebrow">Experiência do paciente</p><h2>Painel de gestão da avaliação do atendimento</h2><p>Acompanhe os indicadores de satisfação, gerencie as perguntas e realize o acompanhamento das avaliações que exigem atenção.</p><ul>' +
    '<li><strong>Gerente</strong><span>Todos os setores, perguntas, equipe, QR Codes e TV Wall</span></li><li><strong>Administrador de setor</strong><span>Perguntas, resultados e contatos do seu setor</span></li><li><strong>Visualizador</strong><span>Somente consulta dos resultados, sem telefones</span></li></ul></aside></div>');
  app.classList.add("login");
  showPw(["pw"]);
  var em0 = $("em"); if (em0 && window.matchMedia && window.matchMedia("(min-width:700px)").matches) { try { em0.focus({ preventScroll: true }); } catch (x) {} }
  $("pw").onkeyup = $("pw").onkeydown = function (e) { try { $("caps").hidden = !(e.getModifierState && e.getModifierState("CapsLock")); } catch (x) {} };
  $("f").onsubmit = function (e) {
    e.preventDefault();
    var er = $("er"), go = $("go"), em = $("em").value.trim(), pw = $("pw").value;
    if (!em || !pw) { er.textContent = "Preencha e-mail e senha."; return; }
    er.textContent = ""; go.disabled = true; go.textContent = "Entrando...";
    api("POST", "/api/login", { email: em, senha: pw })
      .then(entrou)
      .catch(function (x) { er.textContent = x.message; go.disabled = false; go.textContent = "Entrar"; });
  };
}

function shell() {
  var grupos = [
    { titulo: "Visão geral", itens: [["res", "Painel e indicadores", "M0 3h20v18H0z M4 15l4-4 3 2 5-6"]] },
    { titulo: "Gestão", itens: isV() ? [] : [["per", "Perguntas", "M6 2h9l4 4v16H5V2z M8 12h8 M8 16h8"], ["eq", "Equipe", "M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2 M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 11a4 4 0 0 0 0-8"]] },
    { titulo: "Administração", itens: isV() ? [] : [["ctt", "Contatos", "M4 4h16v16H4z M4 7l8 6 8-6"]].concat(isG() ? [["set", "Setores", "M3 21h18 M5 21V5l7-3 7 3v16 M9 9h1 M14 9h1 M9 13h1 M14 13h1"], ["audit", "Auditoria", "M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5"]] : []) },
    { titulo: "Minha conta", itens: [["senha", "Alterar senha", "M7 11V7a5 5 0 0 1 10 0v4 M5 11h14v10H5z"]] }
  ];
  var menu = grupos.map(function (g) { return g.itens.length ? '<div class="admin-nav-group"><p>' + g.titulo + '</p>' + g.itens.map(function (t) { return '<button class="admin-nav-item" id="t-' + t[0] + '" data-t="' + t[0] + '" title="' + t[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + t[2] + '"></path></svg><span>' + t[1] + '</span></button>'; }).join("") + '</div>' : ""; }).join("");
  draw('<div class="admin-shell"><aside class="admin-sidebar" id="admin-sidebar"><div class="sidebar-brand"><span class="brand-mark" aria-hidden="true">F</span><div class="brand-copy"><strong>FHDOD</strong><small>Área administrativa</small></div><button class="sidebar-collapse" id="collapse-nav" type="button" aria-label="Recolher menu" title="Recolher menu">‹</button></div><nav class="admin-nav" aria-label="Navegação administrativa">' + menu + '</nav><div class="sidebar-user"><span class="user-avatar" aria-hidden="true">' + esc(String(ME.nome || "U").trim().charAt(0).toUpperCase()) + '</span><span class="user-copy"><strong>' + esc(ME.nome) + '</strong><small>' + esc(papelTxt(ME)) + '</small></span></div><button class="sidebar-logout" id="out">Sair da conta <span aria-hidden="true">↗</span></button></aside><button class="sidebar-backdrop" id="nav-backdrop" aria-label="Fechar menu" hidden></button><section class="admin-content"><div class="mobile-nav-top"><button class="ghost" id="open-nav" aria-expanded="false" aria-controls="admin-sidebar">☰ Menu</button><span>FHDOD · Área administrativa</span></div><section class="workspace-heading"><div><span class="eyebrow">FHDOD · Experiência do paciente</span><h1>Painel de gestão</h1><p>Indicadores, acompanhamento e configuração da pesquisa.</p></div>' + UI.badge("Ambiente administrativo") + '</section><div class="dtop"><p class="who"><strong>' + esc(ME.nome) + '</strong><br><span class="mut">' + esc(papelTxt(ME)) + '</span></p><span class="sp"></span>' + (isG() ? '<a class="ghost" href="/api/admin/tv" target="_blank" rel="noopener">TV Wall</a>' : "") + '</div><div id="tab"><p class="mut">Carregando…</p></div></section></div>');
  app.classList.add("wide");
  var side = $("admin-sidebar"), backdrop = $("nav-backdrop");
  try { if (localStorage.getItem("fhdod-nav-collapsed") === "1") app.classList.add("nav-collapsed"); } catch (e) {}
  $("collapse-nav").onclick = function () { var collapsed = app.classList.toggle("nav-collapsed"); try { localStorage.setItem("fhdod-nav-collapsed", collapsed ? "1" : "0"); } catch (e) {} this.setAttribute("aria-label", collapsed ? "Expandir menu" : "Recolher menu"); this.title = collapsed ? "Expandir menu" : "Recolher menu"; };
  function closeNav() { app.classList.remove("nav-open"); $("open-nav").setAttribute("aria-expanded", "false"); backdrop.hidden = true; }
  $("open-nav").onclick = function () { app.classList.add("nav-open"); this.setAttribute("aria-expanded", "true"); backdrop.hidden = false; side.querySelector("button[data-t]").focus(); };
  backdrop.onclick = closeNav;
  $("out").onclick = function () { pararVivo(); api("POST", "/api/logout").then(function () { ME = null; DATA = []; UPDT = null; loginView(); }, function () { loginView(); }); };
  document.querySelectorAll(".admin-nav button[data-t]").forEach(function (b) { b.onclick = function () { setTab(b.dataset.t); closeNav(); }; });
  loadData(function () { updBadge(); setTab(TAB); });
}
function setTab(t) {
  if (TAB === "per" && QBUSY) { qmsg("Aguarde a conclusão do salvamento."); return; }
  if (TAB === "per" && QDIRTY && !window.confirm("Há alterações não salvas nas perguntas. Deseja descartá-las?")) return;
  QDIRTY = false;
  TAB = t;
  pararVivo();
  document.querySelectorAll(".admin-nav button[data-t]").forEach(function (b) { if (b.dataset.t === t) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  ({ res: viewRes, ctt: viewCtt, per: viewPer, set: viewSet, eq: viewEq, senha: viewSenha, audit: viewAuditoria })[t]();
  if (t === "res") iniciarVivo();
}

/* ---------- Resultados ---------- */
function exportUrl() { var q = ["p=" + F.p]; if (F.s) q.push("s=" + F.s); if (F.t) q.push("t=" + encodeURIComponent(F.t)); if (F.u) q.push("u=" + encodeURIComponent(F.u)); return "/api/admin/export.xlsx?" + q.join("&"); }
function viewRes() {
  $("tab").innerHTML = '<div class="dtop"><p class="mut" id="upd" style="margin:0"></p><span class="sp"></span><button class="ghost" id="rf">Atualizar</button><button class="ghost" id="pt">Imprimir</button><a class="ghost" id="ex" href="#">Exportar Excel</a></div><p class="prn" id="prn"></p><div id="vivo"></div><div class="filters">' +
    sel("fp", "Período", [["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"], ["all", "Todo o período"]], F.p) +
    (all() ? sel("fs", "Setor", [["", "Todos os setores"]].concat(setOpts(true)), F.s) : "") +
    sel("ft", "Turno", [["", "Todos"], ["Dia", "Dia"], ["Noite", "Noite"]], F.t) + sel("fu", "Tipo de atendimento", [["", "Todos"], ["SUS", "SUS"], ["Plano de Saúde", "Plano de Saúde"], ["Particular", "Particular"]], F.u) + '</div><div id="dbody"></div>';
  $("rf").onclick = function () { $("rf").disabled = true; $("dbody").innerHTML = '<p class="mut">Atualizando…</p>'; loadData(function () { updBadge(); if (TAB === "res" && $("dbody")) { $("rf").disabled = false; updRes(); } }); };
  $("pt").onclick = function () { window.print(); };
  $("ex").onclick = function () { $("ex").href = exportUrl(); };
  [["fp", "p"], ["fs", "s"], ["ft", "t"], ["fu", "u"]].forEach(function (f) { var el = $(f[0]); if (el) el.onchange = function () { F[f[1]] = this.value; updRes(); }; });
  updRes();
}
function updRes() {
  var rows = filt(), pl = { 7: "últimos 7 dias", 30: "últimos 30 dias", 90: "últimos 90 dias", all: "todo o período" };
  $("dbody").innerHTML = body(rows) + (rows.length ? '<div id="rpq"></div>' : "");
  if (rows.length) carregarRPQ();
  $("upd").textContent = UPDT ? "Atualizado às " + UPDT.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
  $("prn").textContent = "Fundação Hospitalar Dr. Oswaldo Diesel - Avaliação do atendimento. Período: " + pl[F.p] + ". Gerado em " + new Date().toLocaleString("pt-BR") + ".";
}



/* ---------- Resultado por pergunta (período e setor do filtro) ---------- */
var RPQ_ABERTO = false;
var TIPO_TXT = { escala: "Nota (1 a 5)", nps: "Recomendação (0 a 10)", positivos: "Aspectos positivos", negativos: "Aspectos a aprimorar" };
function carregarRPQ() {
  var target = $("rpq");
  api("GET", "/api/admin/resultado-perguntas?" + exportUrl().split("?")[1]).then(function (j) {
    var el = $("rpq"); if (!el || el !== target) return;
    var ultimo = null, linhas = j.itens.map(function (x) {
      var cab = x.setor !== ultimo ? '<tr class="grp"><td colspan="4"><strong>' + esc(sname(x.setor)) + "</strong></td></tr>" : ""; ultimo = x.setor;
      var res = x.tipo === "escala" ? "<b>" + fmt1(x.media) + "</b>/5 · " + x.satisfeitos + "% satisfeitos"
        : x.tipo === "nps" ? "<b>" + fmt1(x.media) + "</b>/10 · NPS " + x.nps
        : (x.opcoes.length ? esc(x.opcoes.map(function (o) { return o[0] + " (" + o[1] + ")"; }).join(", ")) : "<em>sem escolhas</em>");
      return cab + "<tr><td>" + esc(x.texto) + '</td><td class="mut">' + TIPO_TXT[x.tipo] + "</td><td>" + x.total + "</td><td>" + res + "</td></tr>";
    }).join("");
    el.innerHTML = '<details class="pnl rpq"' + (RPQ_ABERTO ? " open" : "") + '><summary><h3>Resultado por pergunta</h3></summary><p class="mut" style="margin:8px 0">Apresenta os resultados de cada pergunta conforme os filtros selecionados. Perguntas excluídas permanecem no histórico enquanto houver respostas no período.</p><div class="tbl-wrap"><table class="tbl"><caption class="sr">Resultado por pergunta</caption><thead><tr><th>Pergunta</th><th>Tipo</th><th>Respostas</th><th>Resultado</th></tr></thead><tbody>' + (linhas || '<tr><td colspan="4" class="mut">Sem respostas no período.</td></tr>') + "</tbody></table></div></details>";
    el.querySelector("details").ontoggle = function () { RPQ_ABERTO = this.open; };
  }).catch(function (e) { if (!falhou(e) && $("rpq") === target && target) target.innerHTML = '<p class="note" role="alert">' + esc(e.message) + '</p>'; });
}

/* ---------- Ao vivo: respostas já gravadas, mesmo de quem ainda não terminou ---------- */
var VIVO = null, VIVOCOUNT = null, VIVOBUSY = false;
function pararVivo() { if (VIVO) { clearInterval(VIVO); VIVO = null; } }
function iniciarVivo() { pararVivo(); carregarVivo(); VIVO = setInterval(function () { if (!document.hidden) carregarVivo(); }, 8000); }
function ha(seg) { return seg < 60 ? "agora" : seg < 3600 ? "há " + Math.floor(seg / 60) + " min" : seg < 86400 ? "há " + Math.floor(seg / 3600) + " h" : "há " + Math.floor(seg / 86400) + " d"; }
function resumoResp(rs) {
  return rs.map(function (r) {
    if (r.tipo === "escala") return '<span class="rsp" title="' + esc(r.texto) + '">P' + r.ordem + ": <b>" + r.n + "</b>/5</span>";
    if (r.tipo === "nps") return '<span class="rsp" title="' + esc(r.texto) + '">Recomenda: <b>' + r.n + "</b>/10</span>";
    var v = (r.v || []).filter(function (x) { return !none(x) || r.tipo === "negativos"; });
    return '<span class="rsp" title="' + esc(r.texto) + '">' + (r.tipo === "positivos" ? "Bom" : "Melhorar") + ": " + (v.length ? esc(v.join(", ")) : "<em>nenhum</em>") + "</span>";
  }).join("");
}
function paintVivo(j) {
  var el = $("vivo"); if (!el) return;
  var it = j.itens, ag = it.filter(function (x) { return x.ao_vivo; }), ab = it.length - ag.length;
  if (!it.length) { el.innerHTML = '<section class="pnl vivo"><h3><i class="dot off" aria-hidden="true"></i>Ao vivo</h3><p class="mut" style="margin:0">Ninguém está respondendo agora. Cada resposta aparece aqui no instante em que o paciente avança, mesmo que ele não termine o formulário.</p></section>'; return; }
  var linhas = it.slice(0, 12).map(function (x) {
    return "<tr><td>" + esc(sname(x.setor)) + '</td><td>' + (x.ao_vivo ? '<span class="bdg live">Respondendo agora</span>' : '<span class="bdg">Não terminou</span>') + '<br><span class="mut">' + ha(x.ha_seg) + '</span></td><td><span class="prog" role="img" aria-label="' + x.respondidas + " de " + x.total + ' perguntas respondidas">' + (function () { var h = ""; for (var i = 0; i < x.total; i++) h += "<i" + (i < x.respondidas ? ' class="on"' : "") + "></i>"; return h; })() + "</span> " + x.respondidas + "/" + x.total + "</td><td>" + resumoResp(x.respostas) + "</td></tr>";
  }).join("");
  el.innerHTML = '<section class="pnl vivo"><h3><i class="dot' + (ag.length ? "" : " off") + '" aria-hidden="true"></i>Ao vivo: <span>' + ag.length + " respondendo agora</span>, <span>" + ab + ' não terminaram</span> <small class="mut">(últimos 7 dias)</small></h3><p class="mut" style="margin:0 0 8px">Cada resposta é gravada no instante em que o paciente avança. Estas avaliações ainda não entram nos indicadores abaixo, que contam só as enviadas. Atualiza sozinho a cada 8 segundos.</p><div class="tbl-wrap"><table class="tbl"><caption class="sr">Avaliações em andamento</caption><thead><tr><th>Setor</th><th>Situação</th><th>Progresso</th><th>Respostas até agora</th></tr></thead><tbody>' + linhas + "</tbody></table></div>" + (it.length > 12 ? '<p class="mut" style="margin:8px 0 0">Mostrando as 12 mais recentes de ' + it.length + ".</p>" : "") + "</section>";
}
function carregarVivo() {
  if (VIVOBUSY) return;
  VIVOBUSY = true;
  var target = $("vivo"), me = ME;
  api("GET", "/api/admin/andamento").then(function (j) {
    if (TAB !== "res" || $("vivo") !== target || ME !== me) return;
    paintVivo(j);
    // Alguém terminou uma avaliação: atualiza os indicadores sozinho (sem mexer nos filtros)
    var mudou = VIVOCOUNT == null ? j.concluidas !== DATA.length : j.concluidas !== VIVOCOUNT;
    VIVOCOUNT = j.concluidas;
    if (mudou) return loadData(function () { updBadge(); if (TAB === "res" && $("dbody")) updRes(); });
  }).catch(function (e) { if (ME !== me) return; if (falhou(e)) pararVivo(); else if ($("vivo") === target && target) target.innerHTML = '<p class="note" role="status">Não foi possível atualizar as avaliações em andamento. Uma nova tentativa será realizada automaticamente.</p>'; })
    .finally(function () { VIVOBUSY = false; });
}

function contatosInativos() { var rows = DATA.filter(function (r) { return r.contato_disponivel && !r.contato_ativo && (!CT.s || r.setor === CT.s); }); return '<details class="pnl"><summary>Contatos desativados (' + rows.length + ')</summary>' + rows.map(function (r) { return '<div class="row inactive"><span>' + esc(sname(r.setor)) + ' · ' + esc(fmtData(r.data_atendimento)) + ' · Desativado</span><button class="btn o" data-reativar-contato="' + r.id + '">Reativar contato</button></div>'; }).join("") + "</details>"; }

/* ---------- Contatos (telefones de avaliações abaixo da média) ---------- */
function viewCtt() {
  var rows = DATA.filter(function (r) { return r.telefone && (!CT.st || r.contato_status === CT.st) && (!CT.s || r.setor === CT.s); });
  $("tab").innerHTML = '<p class="mut">Contatos de respondentes que autorizaram o acompanhamento de sua avaliação. Utilize os canais abaixo para compreender a experiência relatada e registre as providências adotadas. O telefone deve ser utilizado exclusivamente para essa finalidade.</p><div class="filters">' +
    sel("cs", "Situação", [["", "Todas"], ["pendente", "Pendentes"], ["contatado", "Contatadas"], ["resolvido", "Resolvidas"]], CT.st) +
    (all() ? sel("cx", "Setor", [["", "Todos os setores"]].concat(setOpts()), CT.s) : "") + '</div><div class="cards">' +
    (rows.length ? rows.map(function (r) {
      var neg = r.neg.filter(function (x) { return !none(x); });
      var phone = String(r.telefone).replace(/\D/g, "");
      if (phone.length === 10 || phone.length === 11) phone = "55" + phone;
      return '<article class="pnl" data-id="' + r.id + '"><h3>' + esc(sname(r.setor)) + ' <span class="bdg" style="margin-left:6px">' + STL[r.contato_status] + '</span></h3><p class="mut">Atendimento em ' + fmtData(r.data_atendimento) + " · " + esc(r.turno) + " · " + esc(r.respondente) + " · " + esc(r.tipo_atendimento) + "</p><p>Nota média: <strong>" + (r.nota_media == null ? "-" : fmt1(r.nota_media) + "/5") + "</strong> · Recomendação: <strong>" + r.nps + "/10</strong></p>" + (neg.length ? "<p>Pontos a melhorar: " + esc(neg.join(", ")) + "</p>" : "") +
        '<p class="contact-number">' + esc(fmtTel(phone.slice(0, 2) === "55" ? phone.slice(2) : phone)) + '</p><div class="row contact-actions"><a class="btn o" href="tel:+' + phone + '" aria-label="Ligar para o telefone informado">Ligar</a><a class="btn whatsapp" href="https://wa.me/' + phone + '" target="_blank" rel="noopener noreferrer" aria-label="Abrir conversa no WhatsApp (nova aba)">WhatsApp ↗</a></div>' +
        '<div class="fld">' + sel("st" + r.id, "Situação", [["pendente", "Pendente"], ["contatado", "Contatado"], ["resolvido", "Resolvido"]], r.contato_status) + '</div><div class="fld"><label for="ob' + r.id + '">Observações (até 500 caracteres)</label><textarea id="ob' + r.id + '" maxlength="500" rows="3">' + esc(r.contato_obs || "") + '</textarea></div><div class="row"><button class="btn" data-a="save">Salvar</button><button class="btn o" data-a="del">Desativar contato</button></div><p class="msg" role="status"></p></article>';
    }).join("") : '<p class="mut">Nenhum contato com estes filtros.</p>') + "</div>" + contatosInativos();
  document.querySelectorAll("[data-reativar-contato]").forEach(function (button) { button.onclick = function () { var r = DATA.find(function (x) { return x.id === +button.dataset.reativarContato; }); button.disabled = true; api("PATCH", "/api/admin/avaliacoes/" + r.id + "/contato", { status: r.contato_status, obs: r.contato_obs, ativo: true }).then(function () { return loadData(function () { updBadge(); viewCtt(); }); }).catch(function (e) { button.disabled = false; if (!falhou(e)) window.alert(e.message); }); }; });
  $("cs").onchange = function () { CT.st = this.value; viewCtt(); };
  if ($("cx")) $("cx").onchange = function () { CT.s = this.value; viewCtt(); };
  document.querySelectorAll("article[data-id] button").forEach(function (b) {
    b.onclick = function () {
      var art = b.closest("article"), id = +art.dataset.id, msg = art.querySelector(".msg"), apagar = b.dataset.a === "del";
      if (apagar && !confirm("Desativar este contato? Os dados serão preservados e o contato poderá ser reativado.")) return;
      var st = art.querySelector("select").value, ob = art.querySelector("textarea").value;
      b.disabled = true; msg.className = "msg"; msg.textContent = "Salvando...";
      api("PATCH", "/api/admin/avaliacoes/" + id + "/contato", { status: st, obs: ob, apagar: apagar }).then(function () {
        var r = DATA.filter(function (x) { return x.id === id; })[0]; r.contato_status = st; r.contato_obs = ob || null; if (apagar) { r.telefone = null; r.contato_ativo = 0; }
        updBadge(); if (apagar || (CT.st && CT.st !== st)) viewCtt(); else { msg.className = "msg ok"; msg.textContent = "Salvo."; b.disabled = false; art.querySelector("h3 .bdg").textContent = STL[st]; }
      }).catch(function (e) { if (falhou(e)) return; b.disabled = false; msg.textContent = e.message; });
    };
  });
}

/* ---------- Perguntas (gerente: todos os setores; administrador: o seu setor) ---------- */
var TIPOS = [["escala", "Nota de satisfação (5 níveis)"], ["positivos", "Aspectos positivos (múltipla escolha)"], ["negativos", "Aspectos a aprimorar (múltipla escolha)"]];
var QSHOW = false;
var QL = [], MAXQ = 30, QDIRTY = false, QBUSY = false;
window.addEventListener("beforeunload", function (e) { if (QDIRTY || QBUSY) { e.preventDefault(); e.returnValue = ""; } });
function viewPer() {
  var ss = mySet(); if (!ss.length) { $("tab").innerHTML = UI.empty("Nenhum setor disponível", "Ative um setor para editar as perguntas."); return; } if (!QS || !ss.some(function (s) { return s.id === QS; })) QS = ss[0].id;
  $("tab").innerHTML = '<p class="mut">Configure até ' + MAXQ + ' perguntas por setor. Utilize os controles para editar, reordenar ou desativar perguntas e, ao concluir, selecione <strong>Salvar alterações</strong>. A pergunta de <strong>recomendação de 0 a 10</strong> é obrigatória e permite apenas a edição do enunciado e da posição. As perguntas de satisfação são obrigatórias; as de múltipla escolha são opcionais. As alterações serão aplicadas às próximas avaliações, preservando os enunciados e as respostas do histórico.</p>' +
    (all() ? '<div class="filters">' + sel("qs", "Setor", setOpts(true), QS) + "</div>" : "<h2>" + esc(sname(QS)) + "</h2>") + '<div id="qed"><p class="mut">Carregando…</p></div>';
  if ($("qs")) $("qs").onchange = function () { if (QDIRTY && !window.confirm("Há alterações não salvas. Deseja descartá-las e trocar de setor?")) { this.value = QS; return; } QDIRTY = false; QS = this.value; loadQ(); };
  loadQ();
}
function loadQ(depois) {
  var setor = QS, target = $("qed");
  return api("GET", "/api/admin/perguntas/" + setor).then(function (qs) {
    if (TAB !== "per" || QS !== setor || $("qed") !== target) return;
    QL = qs.map(function (q) { return { id: q.id, texto: q.texto, tipo: q.tipo, opcoesTxt: (q.opcoes || []).join("\n"), ativa: q.ativa }; });
    QDIRTY = false; drawQ(); carregarHistoricoPerguntas(setor); if (depois) depois();
  }).catch(function (e) { if (!falhou(e) && $("qed") === target && QS === setor && target) target.innerHTML = '<div class="note">' + esc(e.message) + "</div>"; });
}
function carregarHistoricoPerguntas(setor) {
  var target = $("qhistory-body"); if (!target) return;
  target.innerHTML = '<p class="mut">Carregando histórico…</p>';
  api("GET", "/api/admin/perguntas/" + setor + "/historico").then(function (items) {
    if (TAB !== "per" || QS !== setor || !(target = $("qhistory-body"))) return;
    if (!items.length) { target.innerHTML = '<div class="empty-state"><strong>Nenhuma versão registrada ainda</strong><p>As próximas alterações salvas aparecerão aqui.</p></div>'; return; }
    function lista(rows) { return '<ol class="version-questions">' + rows.map(function (q) { return '<li><strong>' + q.ordem + '. ' + esc(q.texto) + '</strong><span>' + esc(TIPO_TXT[q.tipo] || q.tipo) + ' · ' + (q.ativa ? 'Ativa' : 'Desativada') + (q.opcoes && q.opcoes.length ? ' · ' + esc(q.opcoes.join(', ')) : '') + '</span></li>'; }).join("") + '</ol>'; }
    target.innerHTML = items.map(function (item, i) {
      var d = item.detalhes, stamp = new Date(item.criado_em), when = Number.isNaN(stamp.getTime()) ? "Data indisponível" : stamp.toLocaleString("pt-BR");
      var snapshots = d && d.anterior && d.nova ? '<details class="version-detail"><summary>Ver perguntas antes e depois</summary><div class="version-columns"><div><h4>Antes</h4>' + lista(d.anterior) + '</div><div><h4>Depois</h4>' + lista(d.nova) + '</div></div></details>' : '<p class="mut">Registro antigo; detalhes da versão não estavam disponíveis.</p>';
      return '<article class="version-entry"><div><strong>Versão registrada em ' + esc(when) + '</strong><span> por ' + esc(item.usuario || "conta desativada") + '</span></div>' + snapshots + '</article>';
    }).join("");
  }).catch(function (e) { if (!falhou(e) && $("qhistory-body")) $("qhistory-body").innerHTML = '<p class="err" role="alert">Não foi possível carregar o histórico: ' + esc(e.message) + '</p>'; });
}
function qmsg(t, ok) { var m = $("qmsg"); if (m) { m.className = "msg" + (ok ? " ok" : ""); m.textContent = t; } }
function drawQ() {
  var n = QL.filter(function (q) { return q.ativa; }).length;
  $("qed").innerHTML = '<label class="sh"><input type="checkbox" id="qshow"' + (QSHOW ? " checked" : "") + '> Mostrar perguntas desativadas</label>' + QL.map(function (q, i) {
    if (!q.ativa && !QSHOW) return "";
    var nps = q.tipo === "nps", ch = q.tipo === "positivos" || q.tipo === "negativos";
    return '<fieldset class="pnl qe' + (!q.ativa ? " inactive" : "") + '" data-i="' + i + '" style="margin-bottom:12px"><legend><strong>Pergunta ' + (i + 1) + (nps ? " (recomendação de 0 a 10)" : "") + (q.id ? "" : " (nova)") + '</strong></legend>' +
      '<div class="row qtools"><button type="button" class="ghost" data-a="up"' + (i === 0 ? " disabled" : "") + ' aria-label="Subir a pergunta ' + (i + 1) + '">↑ Subir</button><button type="button" class="ghost" data-a="down"' + (i === QL.length - 1 ? " disabled" : "") + ' aria-label="Descer a pergunta ' + (i + 1) + '">↓ Descer</button>' + (nps ? "" : '<button type="button" class="ghost danger" data-a="del" aria-label="' + (q.ativa ? "Desativar" : "Reativar") + ' a pergunta ' + (i + 1) + '">' + (q.ativa ? "Desativar" : "Reativar") + '</button>') + "</div>" +
      '<div class="fld"><label for="qt' + i + '">Texto da pergunta</label><input id="qt' + i + '" class="qt" maxlength="160" value="' + esc(q.texto) + '"></div>' +
      (nps ? '<p class="mut" style="margin:0">Escala de recomendação de 0 a 10. Pergunta obrigatória, que não pode ser desativada.</p>'
        : '<div class="fld">' + sel("qk" + i, "Tipo de resposta", TIPOS, q.tipo) + '</div><div class="fld qo-w"' + (ch ? "" : " hidden") + '><label for="qo' + i + '">Opções (uma por linha, de 2 a 10)</label><textarea id="qo' + i + '" class="qo" rows="5">' + esc(q.opcoesTxt) + '</textarea></div><label class="sh"><input type="checkbox" class="qa"' + (q.ativa ? " checked" : "") + "> Mostrar esta pergunta na pesquisa</label>") + "</fieldset>";
  }).join("") + '<section class="pnl qadd"><h3>Adicionar nova pergunta</h3><p class="mut">Selecione o formato da resposta e adicione a pergunta ao formulário deste setor.</p><div class="row qadd-controls">' + sel("qnt", "Formato da resposta", TIPOS, "escala") + '<button type="button" class="btn" id="qadd"' + (n >= MAXQ ? " disabled" : "") + '>+ Adicionar pergunta</button></div><p class="mut qcount" role="status">' + n + " de " + MAXQ + ' perguntas cadastradas.' + (n >= MAXQ ? ' Limite de perguntas atingido.' : '') + '</p></section><div class="row q-actions"><button type="button" class="ghost" id="qpreview">Visualizar prÃ©via</button><button type="button" class="btn" id="qsave">Salvar alterações</button></div><p class="msg" id="qmsg" role="status"></p><section class="pnl question-history"><h3>Histórico de versões</h3><p class="mut">Registro das mudanças feitas neste setor. As versões antigas sem snapshot seguem identificadas.</p><div id="qhistory-body"><p class="mut">Carregando histórico…</p></div></section>';
  $("qshow").onchange = function () { QSHOW = this.checked; drawQ(); };
  var box = $("qed");
  box.oninput = function (e) {
    var f = e.target.closest(".qe"); if (!f) return; var q = QL[+f.dataset.i];
    QDIRTY = true;
    if (e.target.classList.contains("qt")) q.texto = e.target.value; else if (e.target.classList.contains("qo")) q.opcoesTxt = e.target.value;
  };
  box.onchange = function (e) {
    var f = e.target.closest(".qe"); if (!f) return; var q = QL[+f.dataset.i];
    QDIRTY = true;
    if (e.target.tagName === "SELECT") { q.tipo = e.target.value; f.querySelector(".qo-w").hidden = !(q.tipo === "positivos" || q.tipo === "negativos"); }
    else if (e.target.classList.contains("qa")) { if (!e.target.checked && !window.confirm("Desativar esta pergunta? O histórico será preservado.")) { e.target.checked = true; return; } q.ativa = e.target.checked; drawQ(); }
  };
  box.onclick = function (e) {
    var b = e.target.closest("button"); if (!b || b.disabled) return;
    if (b.id === "qpreview") { previewQ(); return; }
    if (b.id === "qadd") {
      if (QL.filter(function (q) { return q.ativa; }).length >= MAXQ) return;
      var t = $("qnt").value;
      var modelos = { escala: ["Como você avalia o atendimento prestado pela equipe?", ""], positivos: ["Quais aspectos do atendimento você considera positivos?", "Atenção da equipe\nClareza das informações\nConforto do ambiente"], negativos: ["Quais aspectos do atendimento precisam ser aprimorados?", "Tempo de espera\nClareza das informações\nNada a melhorar"] };
      QDIRTY = true; QL.push({ id: null, texto: modelos[t][0], tipo: t, opcoesTxt: modelos[t][1], ativa: true }); drawQ();
      var ni = $("qt" + (QL.length - 1)); if (ni) ni.focus(); return;
    }
    if (b.id === "qsave") return salvarQ();
    var f = b.closest(".qe"); if (!f) return; var i = +f.dataset.i, a = b.dataset.a;
    if (a === "up" && i > 0) { QDIRTY = true; var x = QL[i]; QL[i] = QL[i - 1]; QL[i - 1] = x; drawQ(); }
    else if (a === "down" && i < QL.length - 1) { QDIRTY = true; var y = QL[i]; QL[i] = QL[i + 1]; QL[i + 1] = y; drawQ(); }
    else if (a === "del") {
      if (QL[i].ativa && !window.confirm("Desativar esta pergunta? O histórico será preservado e ela poderá ser reativada.")) return;
      QDIRTY = true; QL[i].ativa = !QL[i].ativa; drawQ();
    }
  };
}
function previewQ() {
  var questions = QL.filter(function (q) { return q.ativa; });
  function sample(q) {
    if (q.tipo === "nps") return '<div class="preview-scale" aria-label="Escala de 0 a 10">' + Array.from({ length: 11 }, function (_, i) { return '<span>' + i + '</span>'; }).join("") + '</div><p class="mut">0 = pouco provável · 10 = muito provável</p>';
    if (q.tipo === "escala") return '<div class="preview-scale preview-five" aria-label="Escala de satisfação de 1 a 5">' + [1, 2, 3, 4, 5].map(function (i) { return '<span>' + i + '</span>'; }).join("") + '</div>';
    return '<div class="preview-options">' + q.opcoesTxt.split("\n").map(function (o) { return o.trim(); }).filter(Boolean).map(function (o) { return '<span><i aria-hidden="true"></i>' + esc(o) + '</span>'; }).join("") + '</div>';
  }
  var dialog = document.createElement("dialog"); dialog.className = "question-preview"; dialog.setAttribute("aria-labelledby", "preview-title");
  dialog.innerHTML = '<div class="preview-head"><div><span class="eyebrow">Prévia do formulário</span><h2 id="preview-title">' + esc(sname(QS)) + '</h2><p class="mut">Esta visualização usa as alterações atuais e não envia respostas.</p></div><button type="button" class="ghost" data-close-preview aria-label="Fechar prévia">Fechar</button></div><div class="preview-questions">' + (questions.length ? questions.map(function (q, i) { return '<section class="preview-question"><span class="preview-number">' + (i + 1) + '</span><div><h3>' + esc(q.texto) + '</h3>' + sample(q) + '</div></section>'; }).join("") : '<div class="empty-state"><strong>Nenhuma pergunta ativa</strong><p>Ative ou adicione uma pergunta para visualizar o formulário.</p></div>') + '</div><div class="row preview-foot"><button type="button" class="btn" data-close-preview>Voltar ao editor</button></div>';
  document.body.appendChild(dialog);
  dialog.querySelectorAll("[data-close-preview]").forEach(function (b) { b.onclick = function () { dialog.close(); }; });
  dialog.addEventListener("close", function () { dialog.remove(); });
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  dialog.showModal();
}
function salvarQ() {
  for (var i = 0; i < QL.length; i++) {
    var q = QL[i], options = q.opcoesTxt.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
    if (q.texto.trim().length < 5 || q.texto.trim().length > 160) { qmsg("Pergunta " + (i + 1) + ": informe um enunciado de 5 a 160 caracteres."); $("qt" + i).focus(); return; }
    if ((q.tipo === "positivos" || q.tipo === "negativos") && (new Set(options).size < 2 || new Set(options).size > 10 || options.some(function (o) { return o.length > 40; }))) { qmsg("Pergunta " + (i + 1) + ": informe de 2 a 10 opções distintas, com até 40 caracteres cada."); $("qo" + i).focus(); return; }
  }
  var out = QL.map(function (q) {
    var ch = q.tipo === "positivos" || q.tipo === "negativos";
    return { id: q.id || undefined, texto: q.texto, tipo: q.tipo, opcoes: ch ? q.opcoesTxt.split("\n").map(function (x) { return x.trim(); }).filter(Boolean) : null, ativa: q.tipo === "nps" ? true : q.ativa };
  });
  QBUSY = true;
  document.querySelectorAll("#qed input,#qed select,#qed textarea,#qed button,#qs").forEach(function (el) { el.disabled = true; });
  qmsg("Salvando...");
  api("PUT", "/api/admin/perguntas/" + QS, { perguntas: out })
    .then(function () { QDIRTY = false; return loadQ(function () { qmsg("Perguntas salvas. As alterações serão aplicadas às próximas avaliações.", true); }); })
    .catch(function (e) { if (falhou(e)) return; drawQ(); qmsg(e.message); })
    .finally(function () { QBUSY = false; if ($("qs")) $("qs").disabled = false; });
}

/* ---------- Setores (só o gerente): criar, renomear, ordenar, ativar e desativar ---------- */
// Endereço do site usado nos links e QR Codes (guardado só neste navegador)
function baseUrl() {
  var b = ""; try { b = localStorage.getItem("fhdod_base") || ""; } catch (e) {}
  b = String(b).trim().replace(/\/+$/, "");
  return origemPublica(b) || location.origin;
}
function origemPublica(value) {
  try {
    var u = new URL(value);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password && !u.search && !u.hash && u.pathname === '/' && u.origin.length <= 300 ? u.origin : '';
  } catch (e) { return ''; }
}
function baseLocal(b) { var h = ""; try { h = new URL(b).hostname; } catch (e) {} return /^(localhost|127\.|0\.0\.0\.0|\[?::1\]?$)/.test(h) || /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h); }
function qrUrl(s) { return "/qr.html?setor=" + encodeURIComponent(s.id) + "&nome=" + encodeURIComponent(s.nome) + "&base=" + encodeURIComponent(baseUrl()); }
function viewSet() {
  $("tab").innerHTML = '<p class="mut">Cadastre os departamentos do hospital. Cada novo setor recebe cinco perguntas iniciais, que podem ser editadas pela gestão, e um link exclusivo para a pesquisa e a geração de QR Code. Depois de criar, cadastre o administrador do setor na aba <strong>Equipe</strong>. Um setor <strong>desativado</strong> deixa de ser exibido na pesquisa e na TV, e seu histórico de avaliações é preservado.</p>' +
    '<section class="pnl" style="margin-bottom:14px"><h3>Novo setor</h3><form id="sf" novalidate class="cards" style="align-items:end">' + fld("sn", "Nome do setor", "text", 'maxlength="60" autocomplete="off" required') + '<div class="fld"><button class="btn" type="submit">Adicionar setor</button></div></form><p class="msg" id="smsg" role="status"></p></section><section class="pnl" style="margin-bottom:14px"><h3>QR Codes e links da pesquisa</h3><div class="row" style="align-items:end"><div class="fld" style="flex:1 1 260px;min-width:0;margin:0"><label for="pub">Endereço do site (usado nos links e nos QR Codes)</label><input id="pub" type="url" inputmode="url" autocomplete="off" placeholder="https://avaliacao.seuhospital.com.br" value="' + esc(baseUrl()) + '"></div><button type="button" class="btn o" id="pubsave">Salvar endereço</button><button type="button" class="btn" id="qrgeral">Imprimir QR Code geral</button><button type="button" class="btn" id="qrall">Imprimir QR Codes de todos os setores</button></div><p class="msg" id="pubmsg" role="status"></p><p class="mut" style="margin:0">Cada setor tem o botão <strong>QR Code</strong> na lista abaixo: abre um cartaz pronto para imprimir (ou salvar em PDF) e permite baixar o QR em PNG ou SVG. O QR Code é gerado aqui mesmo, sem site externo. Cole o cartaz no setor e os pacientes avaliam apontando a câmera do celular.</p></section><div id="slist"></div>';
  function pubMsg() { var b = baseUrl(), m = $("pubmsg"); m.className = "msg"; m.textContent = baseLocal(b) ? "Atenção: " + b + " só funciona neste computador ou na rede interna. Informe o endereço onde o site estiver publicado antes de imprimir os cartazes." : ""; }
  pubMsg();
  $("pubsave").onclick = function () {
    var v = $("pub").value.trim().replace(/\/+$/, ""), m = $("pubmsg");
    v = origemPublica(v);
    if (!v) { m.className = "msg"; m.textContent = "Endereço inválido. Use o formato https://seu-site.com.br, sem caminho, parâmetros ou credenciais."; return; }
    try { localStorage.setItem("fhdod_base", v); } catch (e) {}
    drawSet(); pubMsg(); if (!baseLocal(v)) { m.className = "msg ok"; m.textContent = "Endereço salvo neste navegador. Os links e QR Codes já usam ele."; }
  };
  $("qrgeral").onclick = function () { window.open("/qr.html?geral=1&base=" + encodeURIComponent(baseUrl()), "_blank", "noopener"); };
  $("qrall").onclick = function () { window.open("/qr.html?todos=1&base=" + encodeURIComponent(baseUrl()), "_blank", "noopener"); };
  $("sf").onsubmit = function (e) {
    e.preventDefault(); var m = $("smsg"); m.className = "msg"; m.textContent = "Criando...";
    api("POST", "/api/admin/setores", { nome: $("sn").value }).then(function (j) {
      m.className = "msg ok"; m.textContent = "Setor criado: " + j.nome + ". Link da pesquisa: " + baseUrl() + "/?setor=" + j.id + ". Use o botão QR Code na lista para imprimir o cartaz."; $("sn").value = "";
      return carregarSetores().then(drawSet);
    }).catch(function (x) { if (!falhou(x)) m.textContent = x.message; });
  };
  carregarSetores().then(drawSet).catch(function (e) { if (!falhou(e)) $("slist").innerHTML = '<label class="sh"><input type="checkbox" id="sshow"' + (SSHOW ? " checked" : "") + '> Mostrar setores desativados</label>' + '<div class="note">' + esc(e.message) + "</div>"; });
}
var SSHOW = false, USHOW = false;
function drawSet() {
  var el = $("slist"); if (!el) return;
  el.innerHTML = '<label class="sh"><input type="checkbox" id="sshow"' + (SSHOW ? ' checked' : '') + '> Mostrar setores desativados</label><div class="tbl-wrap"><table class="tbl"><caption class="sr">Setores do hospital</caption><thead><tr><th>Setor</th><th>Situação</th><th>Perguntas</th><th>Avaliações</th><th>Link da pesquisa</th><th>Ações</th></tr></thead><tbody>' +
    S.filter(function (s) { return SSHOW || s.ativo; }).map(function (s, i) {
      return '<tr class="' + (s.ativo ? "" : "inactive") + '" data-id="' + esc(s.id) + '"><td><strong>' + esc(s.nome) + "</strong></td><td>" + (s.ativo ? '<span class="bdg live">Ativo</span>' : '<span class="bdg">Desativado</span>') + "</td><td>" + s.perguntas + "</td><td>" + s.avaliacoes + '</td><td class="slink"><code>' + esc(baseUrl()) + '/?setor=' + esc(s.id) + '</code> <button class="ghost" data-a="cp">Copiar link</button></td><td><div class="row">' +
        '<button class="ghost" data-a="up"' + (i === 0 ? " disabled" : "") + ' aria-label="Subir ' + esc(s.nome) + '">↑</button><button class="ghost" data-a="down"' + (i === S.length - 1 ? " disabled" : "") + ' aria-label="Descer ' + esc(s.nome) + '">↓</button>' +
        '<button class="ghost" data-a="qr"' + (s.ativo ? "" : ' disabled title="Ative o setor para gerar o QR Code"') + '>QR Code</button><button class="ghost" data-a="rn">Renomear</button><button class="ghost" data-a="pq">Perguntas</button><button class="btn o" data-a="tg">' + (s.ativo ? "Desativar" : "Ativar") + "</button></div></td></tr>";
    }).join("") + "</tbody></table></div>";
  $("sshow").onchange = function () { SSHOW = this.checked; drawSet(); };
  el.onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return; var tr = b.closest("tr"), id = tr.dataset.id, a = b.dataset.a, s = S.filter(function (x) { return x.id === id; })[0];
    function patch(corpo) { api("PATCH", "/api/admin/setores/" + id, corpo).then(carregarSetores).then(drawSet).catch(function (x) { if (!falhou(x)) { var m = $("smsg"); m.className = "msg"; m.textContent = x.message; window.scrollTo(0, 0); } }); }
    if (a === "up") patch({ mover: "cima" }); else if (a === "down") patch({ mover: "baixo" });
    else if (a === "rn") { var n = window.prompt("Novo nome do setor:", s.nome); if (n && n.trim() !== s.nome) patch({ nome: n }); }
    else if (a === "tg") { if (s.ativo && !window.confirm("Desativar " + s.nome + "? Ele some da pesquisa e da TV. O histórico continua guardado.")) return; patch({ ativo: !s.ativo }); }
    else if (a === "pq") { QS = id; setTab("per"); }
    else if (a === "qr") { window.open(qrUrl(s), "_blank", "noopener"); }
    else if (a === "cp") { var url = baseUrl() + "/?setor=" + id; try { navigator.clipboard.writeText(url).then(function () { b.textContent = "Copiado"; }, function () { window.prompt("Copie o link:", url); }); } catch (x) { window.prompt("Copie o link:", url); } }
  };
}

/* ---------- Equipe (gerente: todas as contas; administrador: visualizadores do seu setor) ---------- */
function viewEq() {
  api("GET", "/api/admin/usuarios").then(function (us) {
    if (TAB !== "eq" || !ME) return;
    var opts = isG() ? [["admin", "Administrador de setor"], ["visualizador", "Visualizador (somente leitura)"], ["gerente", "Gerente (todos os setores)"]] : [["visualizador", "Visualizador do meu setor"]];
    $("tab").innerHTML = '<p class="mut">' + (isG()
      ? "O <strong>gerente</strong> gerencia todos os setores, resultados e contas. O <strong>administrador</strong> gerencia seu setor (cada setor tem no máximo 1 administrador ativo). O <strong>visualizador</strong> só consulta os resultados e nunca vê telefones."
      : "Crie contas de <strong>visualizador</strong> para o seu setor. Elas só consultam os resultados e nunca veem telefones. Apenas o gerente pode criar administradores.") + ' A senha provisória deve ter pelo menos 8 caracteres e até 72 bytes. A pessoa deverá trocá-la no primeiro acesso.</p><section class="pnl" style="margin-bottom:14px"><h3>Nova conta</h3><form id="nf" novalidate class="cards" style="align-items:end">' +
      fld("nn", "Nome completo", "text", 'maxlength="100" autocomplete="off" required') + fld("ne", "E-mail", "email", 'maxlength="150" autocomplete="off" required') + fld("np", "Senha provisória", "password", 'autocomplete="new-password" required') +
      '<div class="fld"><label for="nr">Perfil</label><select id="nr">' + opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("") + '</select></div><div class="fld" id="nsw"><label for="ns">Setor</label><select id="ns"></select></div><div class="fld"><button class="btn" type="submit">Criar conta</button></div></form><p class="msg" id="nmsg" role="status"></p></section>' +
      '<label class="sh"><input type="checkbox" id="ushow"' + (USHOW ? " checked" : "") + '> Mostrar contas desativadas</label><div class="box tbl-wrap"><table class="tbl"><caption class="sr">Contas da equipe</caption><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Situação</th><th>Ações</th></tr></thead><tbody>' + (us.length ? us.filter(function (u) { return USHOW || u.ativo; }).map(function (u) {
        return '<tr class="' + (u.ativo ? "" : "inactive") + '" data-id="' + u.id + '"><td>' + esc(u.nome) + "</td><td>" + esc(u.email) + "</td><td>" + esc(papelTxt(u)) + "</td><td>" + (u.ativo ? "Ativa" : "Desativada") + "</td><td>" + (u.email === ME.email ? '<span class="mut">Sua conta</span>' : '<div class="row"><button class="btn o" data-a="tog">' + (u.ativo ? "Desativar" : "Ativar") + '</button><button class="btn o" data-a="pw">Nova senha</button></div>') + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="mut">Nenhuma conta ainda.</td></tr>') + '</tbody></table></div><p class="msg" id="emsg" role="status"></p>';
    $("ushow").onchange = function () { USHOW = this.checked; viewEq(); };
    var tg = function () {
      var r = $("nr").value, w = $("nsw");
      if (!isG() || r === "gerente") { w.hidden = true; return; }
      w.hidden = false;
      var o = (r === "visualizador" ? [["", "Todos os setores"]] : []).concat(setOpts());
      $("ns").innerHTML = o.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + "</option>"; }).join("");
    };
    $("nr").onchange = tg; tg();
    $("nf").onsubmit = function (e) {
      e.preventDefault(); var m = $("nmsg"), r = $("nr").value; m.className = "msg"; m.textContent = "Criando...";
      api("POST", "/api/admin/usuarios", { nome: $("nn").value, email: $("ne").value, senha: $("np").value, papel: r, setor_id: !isG() ? ME.setor_id : (r === "gerente" ? null : ($("ns").value || null)) })
        .then(function () { viewEq(); }).catch(function (x) { if (!falhou(x)) m.textContent = x.message; });
    };
    document.querySelectorAll("tr[data-id] button").forEach(function (b) {
      b.onclick = function () {
        var id = +b.closest("tr").dataset.id, m = $("emsg"), corpo;
        if (b.dataset.a === "tog") { corpo = { ativo: b.textContent === "Ativar" }; if (!corpo.ativo && !window.confirm("Desativar esta conta? O histórico será preservado.")) return; }
        else { var s = prompt("Defina uma senha provisória (pelo menos 8 caracteres e até 72 bytes). A troca será obrigatória no próximo acesso:"); if (!s) return; corpo = { senha: s }; }
        m.className = "msg"; m.textContent = "Salvando...";
        api("PATCH", "/api/admin/usuarios/" + id, corpo).then(function () { if (corpo.senha) { m.className = "msg ok"; m.textContent = "Senha alterada."; } else viewEq(); }).catch(function (x) { if (!falhou(x)) m.textContent = x.message; });
      };
    });
  }).catch(function (e) { if (!falhou(e)) $("tab").innerHTML = '<div class="note">' + esc(e.message) + "</div>"; });
}

function viewSenha() {
  pararVivo(); TAB = "senha";
  draw('<section class="pnl senha-card"><h1>Alterar minha senha</h1><p class="mut">' + (ME && ME.trocar_senha ? 'Defina uma senha pessoal para substituir sua senha provisória e liberar o acesso ao painel.' : 'Informe sua senha atual e escolha uma nova senha pessoal.') + '</p><form id="senha-form">' +
    fld('senha-atual', 'Senha atual', 'password', 'autocomplete="current-password" required') +
    fld('senha-nova', 'Nova senha', 'password', 'autocomplete="new-password" minlength="8" required') +
    fld('senha-confirmar', 'Confirme a nova senha', 'password', 'autocomplete="new-password" minlength="8" required') +
    '<label class="senha-visible"><input type="checkbox" id="senha-mostrar"> Mostrar senhas</label><p id="senha-regras" class="mut">Use pelo menos 8 caracteres e até 72 bytes. Prefira uma frase longa e exclusiva. As outras sessões serão encerradas após a alteração.</p><p id="senha-msg" class="msg" role="alert"></p><div class="row"><button class="btn" type="submit" id="senha-salvar">Salvar nova senha</button>' +
    (ME && !ME.trocar_senha ? '<button class="ghost" type="button" id="senha-voltar">Voltar ao painel</button>' : '') + '<button class="ghost" type="button" id="senha-sair">Sair</button></div></form></section>');
  app.classList.add('wide');
  var busy = false;
  ['senha-atual', 'senha-nova', 'senha-confirmar'].forEach(function (id) {
    $(id).setAttribute('aria-describedby', 'senha-regras');
    $(id).oninput = function () { this.removeAttribute('aria-invalid'); $('senha-msg').textContent = ''; };
  });
  $('senha-mostrar').onchange = function () {
    var visible = this.checked;
    ['senha-atual', 'senha-nova', 'senha-confirmar'].forEach(function (id) { $(id).type = visible ? 'text' : 'password'; });
  };
  if ($('senha-voltar')) $('senha-voltar').onclick = boot;
  $('senha-sair').onclick = function () { api('POST', '/api/logout').then(function () { ME = null; loginView(); }).catch(function (e) { $('senha-msg').textContent = e.message; }); };
  $('senha-form').onsubmit = function (e) {
    e.preventDefault(); if (busy) return; var msg = $('senha-msg'), save = $('senha-salvar'), nova = $('senha-nova').value;
    function invalid(id, text) { $(id).setAttribute('aria-invalid', 'true'); msg.textContent = text; $(id).focus(); }
    if (nova.length < 8 || new TextEncoder().encode(nova).length > 72) { invalid('senha-nova', 'Use pelo menos 8 caracteres e no máximo 72 bytes na nova senha.'); return; }
    if (nova === $('senha-atual').value) { invalid('senha-nova', 'Escolha uma senha diferente da atual.'); return; }
    if (nova !== $('senha-confirmar').value) { invalid('senha-confirmar', 'A confirmação não corresponde à nova senha.'); return; }
    busy = true; $('senha-form').setAttribute('aria-busy', 'true'); save.disabled = true; save.textContent = 'Salvando…'; msg.textContent = 'Alterando a senha…';
    api('POST', '/api/senha', { senha_atual: $('senha-atual').value, nova_senha: nova }).then(function () { return api('GET', '/api/me'); }).then(entrou)
      .catch(function (x) { if (!falhou(x) && $('senha-msg')) { $('senha-msg').textContent = x.message; $('senha-salvar').disabled = false; $('senha-salvar').textContent = 'Salvar nova senha'; $('senha-form').removeAttribute('aria-busy'); busy = false; } });
  };
}

function viewAuditoria(antes) {
  var target = $('tab');
  target.innerHTML = '<h2>Auditoria de segurança</h2><p class="mut">Histórico de acessos e alterações. O registro não contém senhas nem números de telefone. A disponibilização de telefones ao navegador também é registrada.</p><div id="audit-list">Carregando…</div>';
  api('GET', '/api/admin/auditoria' + (antes ? '?antes=' + encodeURIComponent(antes) : '')).then(function (rows) {
    if (TAB !== 'audit' || target !== $('tab')) return;
    $('audit-list').innerHTML = '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data e hora</th><th>Responsável</th><th>Ação</th><th>Recurso</th><th>Identificador</th></tr></thead><tbody>' + rows.map(function (x) {
      return '<tr><td>' + esc(new Date(x.criado_em).toLocaleString('pt-BR')) + '</td><td>' + esc(x.usuario || (x.usuario_id ? 'Conta ' + x.usuario_id : 'Sistema / acesso não identificado')) + '</td><td>' + esc(x.acao) + '</td><td>' + esc(x.recurso) + '</td><td>' + esc(x.recurso_id || '—') + '</td></tr>';
    }).join('') + '</tbody></table></div><div class="row"><button class="ghost" id="audit-recentes">Mais recentes</button>' + (rows.length === 100 ? '<button class="ghost" id="audit-mais">Registros anteriores</button>' : '') + '</div>';
    $('audit-recentes').onclick = function () { viewAuditoria(); };
    if ($('audit-mais')) $('audit-mais').onclick = function () { viewAuditoria(rows[rows.length - 1].id); };
  }).catch(function (e) { if (!falhou(e) && TAB === 'audit' && $('audit-list')) $('audit-list').textContent = e.message; });
}

// Sessão sem uso por 15 minutos: sai sozinho
var LASTACT = Date.now();
["click", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, function () { LASTACT = Date.now(); }, true); });
setInterval(function () { if (ME && Date.now() - LASTACT > 9e5) api("POST", "/api/logout").then(function () { ME = null; loginView("Sessão encerrada por inatividade."); }, function () {}); }, 30000);

boot();
