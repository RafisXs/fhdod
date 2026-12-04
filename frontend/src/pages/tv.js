/* Somente dados agregados; rotação de setores independente da atualização. */
var tv = document.getElementById('tv'), rel = document.getElementById('rel');
var TOKEN = new URLSearchParams(location.search).get('token') || '';
var ATUALIZADO = null, TVDATA = null, TVPAGE = 0, TVBUSY = false;
var esc = UI.escape;
function f1(value) { return Metrics.number(value).toFixed(1).replace('.', ','); }
function tom(nota) { return nota == null ? 'nd' : nota >= 4 ? 'ok' : nota >= 3 ? 'mid' : 'bad'; }
function k(label, value, detail, tone) { return UI.metric(label, value, detail, 'k ' + (tone || '')); }
function serie(data) {
  var dias = [], counts = Object.create(null), today = new Date();
  (Array.isArray(data) ? data : []).forEach(function (item) { counts[item.dia] = Math.max(0, Metrics.number(item.n)); });
  for (var i = 13; i >= 0; i--) {
    var day = new Date(today); day.setUTCDate(day.getUTCDate() - i);
    var key = day.toISOString().slice(0, 10); dias.push({ day: key, n: counts[key] || 0 });
  }
  var max = Math.max.apply(null, dias.map(function (item) { return item.n; }).concat([1]));
  return '<div class="trend-chart" role="img" aria-label="Avaliações por dia nos últimos 14 dias"><div class="trend-bars">' + dias.map(function (item, index) {
    var label = index === 13 ? 'Hoje' : item.day.slice(8) + '/' + item.day.slice(5, 7);
    return '<div class="chart-day" title="' + item.day + ': ' + item.n + '"><div class="chart-well"><i class="' + (index === 13 ? 'today' : '') + '" style="height:' + Metrics.ratio(item.n, max) + '%">' + (item.n ? '<b>' + item.n + '</b>' : '') + '</i></div><small>' + (index % 3 === 0 || index === 13 ? label : '&nbsp;') + '</small></div>';
  }).join('') + '</div></div>';
}
function sectors(data) {
  var all = data.setores.slice().sort(function (a, b) { return Metrics.number(b.nota, -1) - Metrics.number(a.nota, -1); });
  var size = typeof innerWidth === 'number' && innerWidth > 1000 ? 4 : 6;
  var pages = Math.max(1, Math.ceil(all.length / size)); TVPAGE %= pages;
  var visible = all.slice(TVPAGE * size, TVPAGE * size + size);
  document.getElementById('page-info').textContent = 'Setores · página ' + (TVPAGE + 1) + ' de ' + pages + ' · troca a cada 12 segundos';
  return '<section class="panel sector-panel"><div class="panel-title"><div><span class="eyebrow">Visão por categoria</span><h2>Satisfação por setor</h2></div><span class="tag">Escala de 1 a 5</span></div><div class="sector-list">' + (visible.length ? visible.map(function (s, index) {
    var note = s.nota == null ? null : Metrics.number(s.nota);
    return '<div class="sector-row ' + tom(note) + '"><span class="rank">' + String(TVPAGE * size + index + 1).padStart(2, '0') + '</span><div class="sector-name"><strong>' + esc(s.nome) + '</strong><small>' + Metrics.number(s.respostas) + ' avaliações</small><div class="track"><i style="width:' + Math.min(100, Math.max(0, Metrics.ratio(note, 5))) + '%"></i></div></div><div class="sector-note"><b>' + (note == null ? '—' : f1(note)) + '</b><small>' + (note == null ? 'sem respostas' : note >= 4 ? 'Satisfeito' : note >= 3 ? 'Regular' : 'Atenção') + '</small></div></div>';
  }).join('') : UI.empty('Nenhum setor ativo', 'Os setores aparecerão aqui quando estiverem disponíveis.')) + '</div><div class="sector-legend"><span><i class="ok"></i>4 a 5 · satisfeito</span><span><i class="mid"></i>3 a &lt;4 · regular</span><span><i class="bad"></i>&lt;3 · atenção</span></div></section>';
}
function paint(data) {
  var op = data.operacao || {}, npsTone = data.nps == null ? '' : data.nps >= 50 ? 'ok' : data.nps >= 0 ? 'mid' : 'bad';
  var best = data.setores.filter(function (s) { return s.nota != null && Metrics.number(s.respostas) > 0; }).sort(function (a, b) { return b.nota - a.nota; })[0];
  var total = Metrics.number(data.total), attention = Metrics.number(data.abaixoMedia);
  tv.innerHTML = '<section class="metrics" aria-label="Indicadores principais">' + k('Avaliações recebidas', total.toLocaleString('pt-BR'), 'Concluídas nos últimos 30 dias') + k('Últimas 24 horas', Metrics.number(data.hoje), 'Avaliações iniciadas e concluídas') + k('Nota de satisfação', data.nota == null ? '—' : f1(data.nota) + '/5', 'Média das perguntas de satisfação', tom(data.nota)) + k('NPS · recomendação', data.nps == null ? '—' : Metrics.number(data.nps), 'Índice de −100 a +100', npsTone) + k('Respostas satisfeitas', Metrics.number(data.satisfeitos) + '%', 'Notas 4 ou 5 entre respostas válidas', 'ok') + '</section><div class="dashboard-grid">' + sectors(data) +
    '<div class="right-column"><section class="panel trend-panel"><div class="panel-title"><div><span class="eyebrow">Evolução do atendimento</span><h2>Participação na pesquisa</h2></div><span class="tag">14 dias · UTC</span></div>' + serie(data.serie) + (total ? '' : '<p class="empty-caption">Sem avaliações concluídas no período. Aguardando novas participações.</p>') + '</section>' +
    '<section class="panel activity-panel"><div class="panel-title"><div><span class="eyebrow">Operação da pesquisa</span><h2>Atividade recente</h2></div><span class="live-dot" aria-label="Atualização automática"></span></div><div class="activity-grid">' + k('Em preenchimento', Metrics.number(op.respondendo), 'Atividade nos últimos 30 min', 'compact') + k('Não concluídas', Metrics.number(op.incompletas), 'Inativas há 30 min · últimos 7 dias', 'compact mid') + k('Concluídas', Metrics.number(op.concluidasHoje), 'Finalizadas nas últimas 24 horas', 'compact ok') + '</div></section></div></div>' +
    '<section class="insights" aria-label="Destaques do período"><div class="insight"><span class="insight-icon">↗</span><div><small>Maior nota média do período</small><strong>' + (best ? esc(best.nome) + ' · ' + f1(best.nota) + '/5' : 'Aguardando avaliações') + '</strong><p>' + (best ? Metrics.number(best.respostas) + ' avaliações neste setor' : 'Os destaques usam somente respostas reais') + '</p></div></div><div class="insight attention"><span class="insight-icon">!</span><div><small>Acompanhamento da qualidade</small><strong>' + attention + ' avaliações que exigem atenção</strong><p>' + Metrics.percent(attention, total) + '% do período · nota média abaixo de 3 ou recomendação até 6</p></div></div></section>';
  relogio();
}
function relogio() {
  var now = new Date();
  rel.innerHTML = '<strong>' + now.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }) + '</strong><small>' + esc(now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', day: '2-digit', month: 'long' })) + '</small>';
}
function load() {
  if (TVBUSY) return;
  TVBUSY = true;
  var controller = new AbortController(), timeout = setTimeout(function () { controller.abort(); }, 15000);
  return fetch('/api/tv' + (TOKEN ? '?token=' + encodeURIComponent(TOKEN) : ''), { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.erro || 'Falha ao atualizar os indicadores.'); return j; }); })
    .then(function (j) {
      if (!Array.isArray(j.setores) || !Array.isArray(j.serie)) throw new Error('Resposta de indicadores inválida.');
      TVDATA = j; ATUALIZADO = new Date(j.atualizadoEm); paint(j);
      var status = document.getElementById('connection'); status.className = 'connected';
      status.textContent = 'Conectado · dados atualizados às ' + ATUALIZADO.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    }).catch(function (error) {
      var message = error.name === 'AbortError' ? 'A atualização demorou mais que o esperado.' : error.message;
      var status = document.getElementById('connection'); status.className = 'disconnected';
      status.textContent = message + (TVDATA ? ' Exibindo a última atualização. Nova tentativa em 30 s.' : ' Nova tentativa em 30 s.');
      if (!TVDATA) tv.innerHTML = UI.empty('Indicadores indisponíveis', message + ' Abra a TV pelo botão TV Wall no painel do gerente.');
    }).finally(function () { clearTimeout(timeout); TVBUSY = false; });
}
document.getElementById('fullscreen').onclick = function () {
  var action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  if (action && action.catch) action.catch(function () { document.getElementById('connection').textContent = 'Use F11 para exibir em tela cheia.'; });
};
document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
load(); relogio(); setInterval(load, 30000); setInterval(relogio, 15000);
setInterval(function () { if (TVDATA && !document.hidden) { TVPAGE++; paint(TVDATA); } }, 12000);
