/* Componentes HTML sem dependências; todo conteúdo dinâmico é escapado. */
var UI = (function () {
  function escape(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function metric(label, value, detail, className) {
    return '<article class="' + escape(className || 'kpi') + '"><small>' + escape(label) + '</small><b>' + escape(value) + '</b><span>' + escape(detail) + '</span></article>';
  }
  function empty(title, detail) { return '<div class="empty-state"><strong>' + escape(title) + '</strong><p>' + escape(detail) + '</p></div>'; }
  function badge(label, state) { return '<span class="status-badge ' + escape(state || '') + '">' + escape(label) + '</span>'; }
  return { escape: escape, metric: metric, empty: empty, badge: badge };
})();
