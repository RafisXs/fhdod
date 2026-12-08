const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../../src/app');
const { pool } = require('../../src/db');
const browser = require('../helpers/browser.cjs');

test('Sidebar respeita perfis, funciona em telas estreitas e oferece prévia e histórico de perguntas', { timeout: 60000 }, async t => {
  const originalQuery = pool.query;
  pool.query = () => { throw new Error('O teste da sidebar não deve consultar o MySQL'); };
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => { await new Promise(resolve => server.close(resolve)); pool.query = originalQuery; await pool.end(); });
  await once(server, 'listening');
  const { cdp, evaluate, until, errors } = await browser(t);
  await cdp('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/admin` });
  await until('document.querySelector(".lg-info h2") !== null');

  async function renderRole(role, setor) {
    return evaluate(`(() => {
      if (typeof pararVivo === 'function') pararVivo();
      ME={id:1,nome:'Conta de teste',papel:${JSON.stringify(role)},setor_id:${JSON.stringify(setor)}};
      S=[{id:'rec',nome:'Recepção',ativo:true}]; DATA=[]; TAB='res';
      api=function(method,url){
        if(url.indexOf('/avaliacoes/paginas')>=0) return Promise.resolve({itens:[],proxima:null});
        if(url==='/api/admin/andamento') return Promise.resolve({concluidas:0,itens:[]});
        if(url==='/api/admin/perguntas/rec') return Promise.resolve([
          {id:1,texto:'Avaliação da equipe',tipo:'escala',opcoes:null,ativa:true},
          {id:2,texto:'Probabilidade de recomendar',tipo:'nps',opcoes:null,ativa:true},
          {id:3,texto:'Ponto positivo',tipo:'positivos',opcoes:['Atenção','Clareza'],ativa:true}
        ]);
        if(url==='/api/admin/perguntas/rec/historico') return Promise.resolve([{id:1,criado_em:'2026-01-01T12:00:00Z',usuario:'Conta de teste',detalhes:{anterior:[{ordem:1,texto:'Pergunta antiga',tipo:'escala',ativa:true}],nova:[{ordem:1,texto:'Avaliação da equipe',tipo:'escala',ativa:true}]}}]);
        return Promise.resolve([]);
      };
      shell(); return true;
    })()`);
  }

  await renderRole('gerente', null);
  await until('document.querySelector("#t-res[aria-current=page]") !== null');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".admin-nav [data-t]")).map(x=>x.dataset.t)'), ['res','per','eq','ctt','set','audit','senha']);
  await evaluate('document.querySelector("#t-per").click()');
  await until('document.querySelector("#qpreview") !== null && document.querySelector(".version-entry") !== null');
  await evaluate('document.querySelector("#qpreview").click()');
  assert.equal(await evaluate('document.querySelector("dialog.question-preview").open'), true);
  assert.ok(await evaluate('document.querySelector("dialog.question-preview").textContent.includes("Probabilidade de recomendar")'));
  await evaluate('document.querySelector("dialog.question-preview [data-close-preview]").click()');

  await renderRole('admin', 'rec');
  await until('document.querySelector("#t-res[aria-current=page]") !== null');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".admin-nav [data-t]")).map(x=>x.dataset.t)'), ['res','per','eq','ctt','senha']);
  await renderRole('visualizador', 'rec');
  await until('document.querySelector("#t-res[aria-current=page]") !== null');
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".admin-nav [data-t]")).map(x=>x.dataset.t)'), ['res','senha']);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'), true);
  await evaluate('document.querySelector("#open-nav").click()');
  assert.equal(await evaluate('document.querySelector("#admin-sidebar").getBoundingClientRect().right>0'), true);
  await evaluate('document.querySelector("#nav-backdrop").click()');
  assert.equal(await evaluate('document.querySelector("#open-nav").getAttribute("aria-expanded")'), 'false');
  assert.deepEqual(errors, []);
});
