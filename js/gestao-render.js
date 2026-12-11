/* ═══════════════════════════════════════════════════════════════════════════
   Gestão Mensal do Google — renderizador da página do cliente (gestao.html)
   e da prévia no Hub. GestaoRender.render(D, { app, nav, state, onState, onEnviar, enviado })
   D = mês no formato de Amanda squad operacional/gestao-mensal/FORMATO.md,
       mais D.evolucao = [{ mes, titulo, itens: { <id da métrica>: valor } }] (montado pelo Hub ao publicar).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var img = function (src, alt, ph) { return src ? '<img src="' + esc(src) + '" alt="' + esc(alt || '') + '" loading="lazy">' : '<div class="ph-img">' + esc(ph || 'sem imagem') + '</div>'; };
  var num = function (v) { if (v == null || v === '') return null; if (typeof v === 'number') return isNaN(v) ? null : v; var n = Number(String(v).replace(/\./g, '').replace(',', '.')); return isNaN(n) ? null : n; };
  var fmtN = function (v) { var n = num(v); return n == null ? '—' : n.toLocaleString('pt-BR'); };
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var nomeMes = function (m, curto) { var p = String(m || '').split('-'); var i = +p[1] - 1; if (!(i >= 0)) return m || ''; var n = MESES[i]; return curto ? n.slice(0, 3) + '/' + String(p[0]).slice(2) : n.charAt(0).toUpperCase() + n.slice(1) + ' de ' + p[0]; };
  var dataBR = function (iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : (iso || ''); };
  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var diaSemana = function (iso) { var d = new Date(iso + 'T12:00:00'); return isNaN(d) ? '' : DIAS[d.getDay()]; };
  // mês N de M do contrato
  var mesesEntre = function (a, b) { var x = String(a || '').split('-'), y = String(b || '').split('-'); if (x.length < 2 || y.length < 2) return null; return (+y[0] - +x[0]) * 12 + (+y[1] - +x[1]); };
  var ICON = {
    fotos: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/></svg>',
    postagem: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    avaliacao: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    ajuste: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 10-10-3-3L5 16z"/><path d="M14 6l3 3"/></svg>',
    relatorio: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    outro: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>'
  };

  function render(D, o) {
    o = o || {};
    var root = o.app, navEl = o.nav;
    var C = D.cliente || {}, M = D.metricas || {}, PF = D.perfil || {};
    var posts = D.postagens || [], hist = D.historico || [], trab = D.trabalho || [], evo = (D.evolucao || []).filter(function (e) { return e && e.itens; });
    var kpis = (M.itens || []).filter(function (k) { return num(k.valor) != null; });
    var parts = [], nav = [];
    var tituloMes = D.titulo || nomeMes(D.mes);
    var total = mesesEntre(C.inicio, C.fim), atual = mesesEntre(C.inicio, D.mes + '-01');
    var secoes = [
      { id: 'mes', t: 'O mês', d: 'O que foi feito e o foco do mês.' },
      posts.length && { id: 'postagens', t: 'Para aprovar', d: posts.length + ' postage' + (posts.length > 1 ? 'ns' : 'm') + ' do mês para você conferir.' },
      (kpis.length || (M.termos || []).length || (M.prints || []).length) && { id: 'metricas', t: 'Resultados', d: 'Os números do seu perfil no Google.' },
      evo.length > 1 && { id: 'evolucao', t: 'Evolução', d: 'Mês a mês desde o início da gestão.' },
      trab.length && { id: 'trabalho', t: 'Trabalho no perfil', d: 'Tudo o que fizemos neste mês.' },
      hist.length && { id: 'historico', t: 'Já no ar', d: 'As postagens que já estão no seu perfil.' }
    ].filter(Boolean);

    // ── capa
    parts.push('<section class="hero"><div class="wrap">' +
      '<div class="eyebrow">Gestão mensal do Perfil da Empresa no Google</div>' +
      '<h1><span class="gt">' + esc(C.nome || 'Cliente') + '</span></h1>' +
      '<p class="lead">' + esc(D.resumo || 'O relatório do mês: as postagens para você aprovar, os números do seu perfil e todo o trabalho que fizemos nele.') + '</p>' +
      '<div class="meta">' +
        '<span class="chip">Mês <b>' + esc(tituloMes) + '</b></span>' +
        (total != null && atual != null && atual >= 0 && atual <= total ? '<span class="chip">Contrato <b>mês ' + (atual + 1) + ' de ' + (total + 1) + '</b></span>' : '') +
        (C.plano ? '<span class="chip">Plano <b>' + esc(C.plano) + '</b></span>' : '') +
        (C.cidade ? '<span class="chip">Cidade <b>' + esc(C.cidade) + '</b></span>' : '') +
      '</div><div class="steps gm-steps">' + secoes.map(function (s, i) {
        nav.push('<a href="#' + s.id + '">' + esc(s.t) + '</a>');
        return '<a class="step" href="#' + s.id + '"><div class="n gt">0' + (i + 1) + '</div><h3>' + esc(s.t) + '</h3><p>' + esc(s.d) + '</p></a>';
      }).join('') + '</div></div></section>');

    // ── o mês
    (function () {
      var cards = [];
      var lim = (C.entregaveis || []).join(' ').match(/(\d+)\s*fotos/i);
      if (num(PF.fotosNoMes) != null) cards.push({ v: fmtN(PF.fotosNoMes) + (lim ? '<small> de ' + lim[1] + '</small>' : ''), l: 'fotos e vídeos novos no perfil este mês', p: lim ? num(PF.fotosNoMes) / +lim[1] : null });
      if (posts.length) cards.push({ v: posts.length, l: 'postagens preparadas para o mês' });
      if (num(PF.avaliacoesNovas) != null) cards.push({ v: fmtN(PF.avaliacoesNovas), l: 'avaliações novas' + (num(PF.respondidas) != null ? ' · ' + fmtN(PF.respondidas) + ' respondidas' : '') });
      if (num(PF.nota) != null) cards.push({ v: num(PF.nota).toFixed(1).replace('.', ','), l: 'nota no Google' + (num(PF.avaliacoes) != null ? ' · ' + fmtN(PF.avaliacoes) + ' avaliações' : '') });
      if (num(PF.fotos) != null) cards.push({ v: fmtN(PF.fotos), l: 'fotos e vídeos no perfil no total' });
      if (num(PF.postagens) != null) cards.push({ v: fmtN(PF.postagens), l: 'postagens no perfil no total' });
      var h = '<section class="part" id="mes"><div class="wrap"><div class="shead"><div><div class="eyebrow">' + esc(tituloMes) + '</div><h2>O seu perfil este mês</h2>' +
        ((D.foco || []).length ? '<p>Foco do mês:</p><div class="gm-foco">' + D.foco.map(function (f) { return '<span>' + esc(f) + '</span>'; }).join('') + '</div>' : '') + '</div></div>';
      if (cards.length) h += '<div class="kpis">' + cards.map(function (c) { return '<div class="kpi"><b class="num">' + c.v + '</b><span>' + esc(c.l) + '</span>' + (c.p != null ? '<div class="gm-bar"><i style="width:' + Math.min(100, Math.round(c.p * 100)) + '%"></i></div>' : '') + '</div>'; }).join('') + '</div>';
      if ((C.entregaveis || []).length) h += '<div class="subt">O que o seu plano inclui todo mês</div><div class="gm-inclui">' + C.entregaveis.map(function (e) { return '<div><i></i>' + esc(e) + '</div>'; }).join('') + '</div>';
      parts.push(h + '</div></section>');
    })();

    // ── postagens para aprovar
    if (posts.length) {
      var h2 = '<section class="part" id="postagens"><div class="wrap"><div class="shead"><div><div class="eyebrow">Para aprovar</div><h2>As postagens de ' + esc(nomeMes(D.mes).split(' de ')[0].toLowerCase()) + '</h2>' +
        '<p>Cada postagem vai para o seu perfil na data indicada, com o botão que leva o cliente direto para o seu WhatsApp. Toque em “Aprovado” ou em “Quero ajustar” e escreva o que mudar. No fim, envie a sua resposta.</p></div></div><div class="items">';
      posts.forEach(function (p, i) {
        var code = p.id || ('P' + (i + 1)); p._code = code;
        var bt = p.botao ? (/^https:\/\//.test(p.link || '') ? '<a class="apb" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.botao) + ' ↗</a>' : '<span class="apb">' + esc(p.botao) + '</span>') : '';
        h2 += '<article class="item gm-post" data-code="' + esc(code) + '"><div class="gm-post-grid"><button class="gm-art" data-lb="' + esc(p.img || '') + '" data-cap="' + esc(p.titulo || '') + '">' + img(p.img, p.titulo, 'arte em produção') + '</button><div>' +
          '<div class="code">' + esc(code) + (p.data ? ' · ' + esc(diaSemana(p.data)).toUpperCase() + ', ' + esc(dataBR(p.data)) + (p.horario ? ' ÀS ' + esc(p.horario) : '') : '') + '</div>' +
          '<h3>' + esc(p.titulo || 'Postagem') + '</h3>' +
          (p.objetivo ? '<p class="why">' + esc(p.objetivo) + '</p>' : '') +
          '<div class="box new" style="margin-top:12px"><div class="lbl">Texto da postagem</div><div class="txt" style="white-space:pre-line">' + esc(p.texto || '') + '</div></div>' +
          '<div class="gm-btnrow">' + bt + ((p.palavras || []).length ? '<span class="gm-kw">' + p.palavras.map(esc).join(' · ') + '</span>' : '') + '</div>' +
          '<div class="act"><button class="btn ok" data-st="ok">✓ Aprovado</button><button class="btn aj" data-st="aj">✎ Quero ajustar</button></div>' +
          '<textarea class="note" placeholder="O que você quer mudar nesta postagem?"></textarea></div></div></article>';
      });
      h2 += '</div><div id="sentbox"></div><div class="resp"><div class="bar"><b id="rcount">0 de ' + posts.length + '</b> postagens respondidas <span class="saving" id="saving"></span><div class="track"><i id="rtrack"></i></div></div>' +
        (o.onEnviar ? '<button class="btn primary" id="enviar">Enviar minha aprovação</button>' : '') +
        '<button class="btn" id="copy">Copiar resposta</button><span class="toast" id="toast"></span></div></div></section>';
      parts.push(h2);
    }

    // ── métricas
    if (secoes.some(function (s) { return s.id === 'metricas'; })) {
      var h3 = '<section class="part" id="metricas"><div class="wrap"><div class="shead"><div><div class="eyebrow">Resultados</div><h2>Como o seu perfil está indo</h2>' +
        '<p>' + (M.periodo ? 'Período: <b>' + esc(M.periodo) + '</b>. ' : '') + 'Números do painel do Google' + (M.fonte ? ' (' + esc(M.fonte) + ')' : '') + '. Cada interação é alguém que viu o seu perfil e agiu: ligou, chamou no WhatsApp, pediu rota ou abriu o site.</p></div></div>';
      if (kpis.length) h3 += '<div class="kpis">' + kpis.map(function (k) {
        var v = num(k.valor), a = num(k.anterior), d = '';
        if (a != null && a > 0) { var pc = Math.round((v - a) / a * 100); d = '<em class="gm-delta ' + (pc > 0 ? 'up' : pc < 0 ? 'down' : '') + '">' + (pc > 0 ? '+' : '') + pc + '% vs. mês anterior (' + fmtN(a) + ')</em>'; }
        else if (a === 0 && v > 0) d = '<em class="gm-delta up">antes: 0</em>';
        return '<div class="kpi"><b class="num">' + fmtN(v) + '</b><span>' + esc(k.label) + '</span>' + d + '</div>';
      }).join('') + '</div>';
      var barras = function (lista, titulo) {
        lista = (lista || []).filter(function (t) { return num(t.valor) != null; });
        if (!lista.length) return '';
        var mx = Math.max.apply(null, lista.map(function (t) { return num(t.valor); })) || 1;
        return '<div class="panel"><div class="subt" style="margin-top:0">' + esc(titulo) + '</div><div class="gm-rank">' + lista.map(function (t) {
          return '<div><span>' + esc(t.termo || t.label) + '</span><b>' + fmtN(t.valor) + '</b><i style="width:' + Math.max(3, Math.round(num(t.valor) / mx * 100)) + '%"></i></div>';
        }).join('') + '</div></div>';
      };
      var bt = barras(M.termos, 'Buscas que mostraram o seu perfil'), bp = barras(M.plataformas, 'Onde as pessoas viram o perfil');
      if (bt || bp) h3 += '<div class="gm-two">' + bt + bp + '</div>';
      if ((M.prints || []).length) h3 += '<div class="subt">Os prints do painel (toque para ampliar)</div><div class="prints">' + M.prints.map(function (p) {
        return '<button class="print" data-lb="' + esc(p.img || '') + '" data-cap="' + esc(p.titulo || '') + '"><div class="ph">' + img(p.img, p.titulo) + '</div><div class="cap"><b>' + esc(p.titulo || '') + '</b></div></button>';
      }).join('') + '</div>';
      parts.push(h3 + '</div></section>');
    }

    // ── evolução mês a mês
    if (evo.length > 1) {
      var nomes = {}; (M.itens || []).forEach(function (k) { nomes[k.id] = k.label; });
      var ids = []; evo.forEach(function (e) { Object.keys(e.itens).forEach(function (k) { if (ids.indexOf(k) < 0 && num(e.itens[k]) != null) ids.push(k); }); });
      var h4 = '<section class="part" id="evolucao"><div class="wrap"><div class="shead"><div><div class="eyebrow">Evolução</div><h2>Mês a mês</h2><p>Como cada número mudou desde o começo da gestão.</p></div></div><div class="gm-evo">';
      ids.forEach(function (id) {
        var vals = evo.map(function (e) { return num(e.itens[id]); }), mx = Math.max.apply(null, vals.filter(function (v) { return v != null; })) || 1;
        h4 += '<div class="panel"><b>' + esc(nomes[id] || id) + '</b><div class="gm-cols">' + evo.map(function (e, i) {
          var v = vals[i];
          return '<div class="' + (e.mes === D.mes ? 'on' : '') + '"><span class="v">' + (v == null ? '—' : fmtN(v)) + '</span><i style="height:' + (v == null ? 0 : Math.max(4, Math.round(v / mx * 100))) + '%"></i><span class="m">' + esc(nomeMes(e.mes, true)) + '</span></div>';
        }).join('') + '</div></div>';
      });
      parts.push(h4 + '</div></div></section>');
    }

    // ── trabalho feito
    if (trab.length) {
      parts.push('<section class="part" id="trabalho"><div class="wrap"><div class="shead"><div><div class="eyebrow">Trabalho no perfil</div><h2>O que fizemos neste mês</h2><p>Cada ação abaixo foi feita dentro do seu Perfil da Empresa no Google para ele aparecer mais e convencer quem procura.</p></div></div><div class="gm-tl">' +
        trab.slice().sort(function (a, b) { return String(a.data || '').localeCompare(String(b.data || '')); }).map(function (t) {
          return '<div class="gm-ev"><div class="ic">' + (ICON[t.tipo] || ICON.outro) + '</div><div><div class="dt">' + esc(dataBR(t.data)) + '</div><b>' + esc(t.titulo) + '</b>' + (t.detalhe ? '<p>' + esc(t.detalhe) + '</p>' : '') + '</div></div>';
        }).join('') + '</div></div></section>');
    }

    // ── histórico
    if (hist.length) {
      parts.push('<section class="part" id="historico"><div class="wrap"><div class="shead"><div><div class="eyebrow">Já no ar</div><h2>Postagens que já estão no seu perfil</h2></div></div><div class="aposts">' +
        hist.map(function (p) {
          return '<div class="apost"><div class="api">' + img(p.img, p.titulo) + '</div><div class="apt">' + (p.data ? '<span class="gm-kw">' + esc(dataBR(p.data)) + '</span>' : '') + (p.titulo ? '<b>' + esc(p.titulo) + '</b>' : '') + '<p>' + esc(p.texto || '') + '</p></div></div>';
        }).join('') + '</div></div></section>');
    }

    // ── próximos passos
    if ((D.proximos || []).length || D.observacoes) {
      parts.push('<section class="part" id="proximos"><div class="wrap"><div class="shead"><div><div class="eyebrow">Próximo mês</div><h2>O que vem a seguir</h2></div></div>' +
        ((D.proximos || []).length ? '<div class="gm-inclui">' + D.proximos.map(function (e) { return '<div><i></i>' + esc(e) + '</div>'; }).join('') + '</div>' : '') +
        (D.observacoes ? '<div class="panel" style="margin-top:14px;white-space:pre-line">' + esc(D.observacoes) + '</div>' : '') + '</div></section>');
    }

    parts.push('<div class="lb" id="lb"><div><img alt=""><p></p></div></div>');
    root.innerHTML = parts.join('');
    if (navEl) navEl.innerHTML = nav.join('');

    // lightbox
    var lb = root.querySelector('#lb');
    root.querySelectorAll('[data-lb]').forEach(function (b) {
      b.addEventListener('click', function () { var s = b.getAttribute('data-lb'); if (!s) return; lb.querySelector('img').src = s; lb.querySelector('p').textContent = b.getAttribute('data-cap') || ''; lb.classList.add('on'); });
    });
    lb.addEventListener('click', function () { lb.classList.remove('on'); });

    // aprovação
    if (posts.length) {
      var state = o.state || {}, enviado = !!o.enviado;
      var msg = function () {
        var ok = [], aj = [], pend = [];
        posts.forEach(function (p) { var s = state[p._code] || {}; var n = p._code + ' (' + (p.titulo || '') + ')'; if (s.st === 'ok') ok.push(n); else if (s.st === 'aj') aj.push('- ' + n + ': ' + (s.nota || 'sem comentário')); else pend.push(p._code); });
        var t = 'Postagens de ' + tituloMes + ' – ' + (C.nome || '') + '\n\n';
        if (ok.length) t += 'Aprovadas: ' + ok.join(', ') + '\n';
        if (aj.length) t += '\nAjustes:\n' + aj.join('\n') + '\n';
        if (pend.length) t += '\nSem resposta: ' + pend.join(', ') + '\n';
        return t;
      };
      var showSent = function () { root.querySelector('#sentbox').innerHTML = enviado ? '<div class="sentbox"><b>Resposta enviada. Obrigado!</b><br>A equipe da Conexa Local já recebeu. Se mudar de ideia em alguma postagem, é só ajustar aqui e enviar de novo.</div>' : ''; };
      var refresh = function () {
        var n = 0;
        root.querySelectorAll('.gm-post').forEach(function (el) {
          var s = state[el.getAttribute('data-code')] || {};
          el.classList.toggle('st-ok', s.st === 'ok'); el.classList.toggle('st-aj', s.st === 'aj');
          el.querySelector('.btn.ok').classList.toggle('on', s.st === 'ok'); el.querySelector('.btn.aj').classList.toggle('on', s.st === 'aj');
          if (s.st) n++;
        });
        root.querySelector('#rcount').textContent = n + ' de ' + posts.length;
        root.querySelector('#rtrack').style.width = (n / posts.length * 100) + '%';
      };
      var mudou = function () { refresh(); if (o.onState) o.onState(state, root.querySelector('#saving')); };
      root.querySelectorAll('.gm-post').forEach(function (el) {
        var code = el.getAttribute('data-code'), ta = el.querySelector('.note');
        ta.value = (state[code] && state[code].nota) || '';
        el.querySelectorAll('[data-st]').forEach(function (b) {
          b.addEventListener('click', function () { var s = state[code] || {}, v = b.getAttribute('data-st'); s.st = s.st === v ? null : v; state[code] = s; mudou(); if (s.st === 'aj') ta.focus(); });
        });
        ta.addEventListener('input', function () { state[code] = state[code] || {}; state[code].nota = ta.value; mudou(); });
      });
      root.querySelector('#copy').addEventListener('click', function () {
        var t = msg(), toast = root.querySelector('#toast');
        var done = function () { toast.textContent = 'Copiado!'; setTimeout(function () { toast.textContent = ''; }, 3000); };
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { prompt('Copie sua resposta:', t); }); else prompt('Copie sua resposta:', t);
      });
      var envBtn = root.querySelector('#enviar');
      if (envBtn) envBtn.addEventListener('click', function () {
        var n = Object.keys(state).filter(function (k) { return state[k] && state[k].st; }).length;
        if (n < posts.length && !confirm('Faltam ' + (posts.length - n) + ' postagens sem resposta. Enviar assim mesmo?')) return;
        envBtn.disabled = true; envBtn.textContent = 'Enviando…';
        Promise.resolve(o.onEnviar(state, msg())).then(function () {
          enviado = true; showSent(); envBtn.disabled = false; envBtn.textContent = 'Enviar de novo';
          root.querySelector('#sentbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, function (e) { envBtn.disabled = false; envBtn.textContent = 'Enviar minha aprovação'; alert('Não foi possível enviar agora. Tente de novo ou use “Copiar resposta”.\n\n' + (e && e.message || '')); });
      });
      if (enviado && envBtn) envBtn.textContent = 'Enviar de novo';
      refresh(); showSent();
    }
  }

  window.GestaoRender = { render: render, nomeMes: nomeMes, dataBR: dataBR };
})();
