/* ═══════════════════════════════════════════════════════════════════════════
   GMN HUB — Gestão Mensal do Google (clientes recorrentes)
   Página: gmn-gestao (showPage → Gestao.abrir()).
   Coleções:
     ghub_gestao          cliente recorrente (id = slug, ex. "acsf"): contrato, plano, entregáveis    [login]
     ghub_gestao_meses    um mês do cliente (id = <slug>_<AAAA-MM>): dados, status, token          [login]
   Página do cliente (gestao.html?r=<token>) reaproveita as coleções públicas do Relatório do Perfil:
     ghub_relatorios_public/{token}  { tipo: 'gestao-mensal', dados, relatorioId, publicadoEm }
     ghub_relatorios_img/{id}        imagens comprimidas
     ghub_relatorios_respostas/{token}  aprovação das postagens (respostas[P1] = { st: ok|aj, nota })
   Formato do mês: Documents/Claude/Amanda squad operacional/gestao-mensal/FORMATO.md
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const COL = 'ghub_gestao', MES = 'ghub_gestao_meses', PUB = 'ghub_relatorios_public', IMG = 'ghub_relatorios_img', RESP = 'ghub_relatorios_respostas';
  const STATUS = {
    producao: { l: 'Em produção', c: 'var(--text-muted)' },
    enviado: { l: 'Enviado ao cliente', c: 'var(--blue)' },
    respondido: { l: 'Cliente respondeu', c: 'var(--yellow)' },
    aprovado: { l: 'Aprovado', c: 'var(--green)' },
    agendado: { l: 'Agendado no Google', c: 'var(--accent)' },
    concluido: { l: 'Mês concluído', c: 'var(--green)' },
  };
  const ST_POST = [['para-aprovar', 'Para aprovar'], ['aprovado', 'Aprovado'], ['ajustar', 'Ajustar'], ['agendado', 'Agendado'], ['publicado', 'Publicado']];
  const TIPOS = [['fotos', 'Fotos e vídeos'], ['postagem', 'Postagem'], ['avaliacao', 'Avaliação'], ['ajuste', 'Ajuste no perfil'], ['relatorio', 'Relatório'], ['outro', 'Outro']];
  const ABAS = [['resumo', 'Resumo'], ['postagens', 'Postagens'], ['metricas', 'Métricas'], ['trabalho', 'Trabalho feito'], ['historico', 'Já no ar'], ['respostas', 'Respostas'], ['json', 'Avançado']];
  const METRICAS_PADRAO = [['visualizacoes', 'Visualizações do perfil'], ['buscas', 'Buscas que mostraram o perfil'], ['interacoes', 'Interações com o perfil'], ['ligacoes', 'Ligações'], ['whatsapp', 'Cliques no WhatsApp'], ['rotas', 'Pedidos de rota'], ['site', 'Cliques no site']];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const genId = (n = 24) => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint8Array(n)); return Array.from(r, (x) => a[x % a.length]).join(''); };
  const slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const fmt = (iso) => iso ? new Date(iso).toLocaleDateString('pt-BR') + ' ' + new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
  const nomeMes = (m, c) => (window.GestaoRender ? GestaoRender.nomeMes(m, c) : m);
  const dataBR = (d) => (window.GestaoRender ? GestaoRender.dataBR(d) : d);
  const mesHoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const somaMes = (m, k) => { const [a, b] = m.split('-').map(Number); const t = a * 12 + (b - 1) + k; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  const toast = (m) => { if (window.UI && UI.toast) return UI.toast(m); const t = document.createElement('div'); t.className = 'gmn-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600); };
  const linkCliente = (token) => location.origin + '/gestao.html?r=' + token;
  const getP = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  function setP(o, p, v) { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach((k, i) => { if (a[k] == null) a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; }

  const css = document.createElement('style');
  css.textContent = '#ges-editor input.form-input,#ges-editor textarea.form-input,#ges-editor select.form-input{background:var(--bg-base);border:1px solid var(--border-bright);border-radius:8px;color:var(--text-primary);font-family:var(--font);font-size:12.5px;padding:8px 10px;outline:none;line-height:1.5;box-sizing:border-box}#ges-editor .form-input:focus{border-color:var(--accent)}' +
    '.ges-card{padding:16px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--bg-card);display:flex;flex-direction:column;gap:8px;cursor:pointer}.ges-card:hover{border-color:var(--border-bright)}' +
    '.ges-meses{display:flex;gap:6px;flex-wrap:wrap}.ges-mes{border:1px solid var(--border);background:var(--bg-card);border-radius:10px;padding:8px 12px;cursor:pointer;font-family:var(--font);color:var(--text-secondary);font-size:12.5px;text-align:left}.ges-mes b{display:block;color:var(--text-primary);font-size:13px}.ges-mes.on{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}.ges-mes.vazio{border-style:dashed}' +
    '.ges-kpi{background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;min-width:150px;flex:1}.ges-kpi b{font-size:20px;display:block}.ges-kpi span{font-size:11.5px;color:var(--text-secondary)}.ges-pill{font-size:11px;font-weight:700;border:1px solid;border-radius:20px;padding:2px 9px;white-space:nowrap}';
  document.head.appendChild(css);

  const S = { clientes: [], meses: [], perfis: [], respostas: {}, cliente: null, mes: null, aba: 'resumo', sujo: false, imgs: {} };

  /* ── Imagens ────────────────────────────────────────────────────────────── */
  const carregarImagem = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('Imagem inválida')); i.src = src; });
  async function comprimir(src) {
    const im = await carregarImagem(src);
    let max = 1600, q = 0.85, out = '';
    for (let t = 0; t < 6; t++) {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      out = c.toDataURL('image/jpeg', q);
      if (out.length < 700000) break;
      max = Math.round(max * 0.8); q = Math.max(0.6, q - 0.06);
    }
    return out;
  }
  const lerArquivo = (f) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(f); });
  async function salvarImagem(src, dono) { const data = await comprimir(src); const id = genId(20); await window.dbSet(IMG, id, { data, relatorioId: dono }); S.imgs[id] = data; return 'img:' + id; }
  async function urlImg(ref) {
    if (!ref || typeof ref !== 'string' || ref.indexOf('img:') !== 0) return ref || '';
    const id = ref.slice(4);
    if (S.imgs[id] === undefined) { const d = await window.dbGet(IMG, id).catch(() => null); S.imgs[id] = (d && d.data) || ''; }
    return S.imgs[id];
  }
  function refsImagens(v, acc = []) {
    if (typeof v === 'string') { if (v.indexOf('img:') === 0) acc.push(v.slice(4)); }
    else if (Array.isArray(v)) v.forEach((x) => refsImagens(x, acc));
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => refsImagens(x, acc));
    return acc;
  }
  const precarregar = (d) => Promise.all(refsImagens(d).map((id) => urlImg('img:' + id)));
  const thumb = (ref, h = 64, w) => { const u = ref && ref.indexOf('img:') === 0 ? S.imgs[ref.slice(4)] : ref; return u ? `<img src="${esc(u)}" style="height:${h}px;width:${w || h}px;object-fit:cover;border-radius:8px;border:1px solid var(--border);display:block">` : `<div style="height:${h}px;width:${w || h}px;border-radius:8px;border:1px dashed var(--border-bright);display:grid;place-items:center;color:var(--text-muted);font-size:10px">sem arte</div>`; };
  // troca data URLs por img:<id> (usado na importação)
  async function guardarImagens(dados, dono, prog) {
    const fontes = [];
    (function walk(v, p) {
      if (typeof v === 'string') { if (v.indexOf('data:image/') === 0) fontes.push(p); }
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, p ? p + '.' + i : String(i)));
      else if (v && typeof v === 'object') Object.keys(v).forEach((k) => walk(v[k], p ? p + '.' + k : k));
    })(dados, '');
    const vistos = {};
    for (let i = 0; i < fontes.length; i++) {
      if (prog) prog(`Guardando imagens ${i + 1} de ${fontes.length}…`);
      const src = getP(dados, fontes[i]), chave = src.length + ':' + src.slice(-64);
      if (!vistos[chave]) vistos[chave] = await salvarImagem(src, dono);
      setP(dados, fontes[i], vistos[chave]);
    }
    (function limpa(v, p) {
      if (typeof v === 'string') { if (/\.(png|jpe?g|webp|gif)$/i.test(v) && !/^https?:/.test(v)) setP(dados, p, ''); }
      else if (Array.isArray(v)) v.forEach((x, i) => limpa(x, p ? p + '.' + i : String(i)));
      else if (v && typeof v === 'object') Object.keys(v).forEach((k) => limpa(v[k], p ? p + '.' + k : k));
    })(dados, '');
  }

  /* ── Carga ──────────────────────────────────────────────────────────────── */
  async function carregar() {
    const [cl, ms, pf] = await Promise.all([window.dbList(COL, 'createdAt'), window.dbList(MES, 'mes'), window.dbList('gmn_perfis', 'createdAt')]);
    S.clientes = cl.sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || '')));
    S.meses = ms; S.perfis = pf;
    await Promise.all(S.meses.filter((m) => m.token).map(async (m) => { S.respostas[m.token] = await window.dbGet(RESP, m.token).catch(() => null); }));
  }
  const mesesDe = (cid) => S.meses.filter((m) => m.clienteId === cid).sort((a, b) => String(a.mes).localeCompare(String(b.mes)));
  function resumoResp(m) {
    const resp = m && m.token && S.respostas[m.token], posts = ((m && m.dados) || {}).postagens || [];
    if (!resp || !resp.respostas) return null;
    let ok = 0, aj = 0;
    posts.forEach((p, i) => { const s = resp.respostas[p.id || 'P' + (i + 1)]; if (s && s.st === 'ok') ok++; else if (s && s.st === 'aj') aj++; });
    return { ok, aj, total: posts.length, enviado: !!resp.enviado, em: resp.enviadoEm || resp.atualizadoEm };
  }
  const statusDe = (m) => { const rr = resumoResp(m); return STATUS[(rr && rr.enviado && m.status === 'enviado') ? 'respondido' : m.status] || STATUS.producao; };
  // meses do contrato (inicio → fim) + meses que já existem
  function mesesContrato(c) {
    const lista = [];
    const ini = String(c.inicio || '').slice(0, 7), fim = String(c.fim || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ini) && /^\d{4}-\d{2}$/.test(fim)) for (let m = ini, n = 0; m <= fim && n < 36; m = somaMes(m, 1), n++) lista.push(m);
    mesesDe(c.id).forEach((x) => { if (lista.indexOf(x.mes) < 0) lista.push(x.mes); });
    return lista.sort();
  }

  /* ── Lista de clientes ──────────────────────────────────────────────────── */
  const G = {};
  window.Gestao = G;
  G.abrir = async () => {
    $('main-content').innerHTML = '<div class="page-wrap" style="color:var(--text-muted)"><i class="bi bi-hourglass-split"></i> Carregando gestão mensal…</div>';
    S.cliente = null; S.mes = null;
    await carregar();
    renderLista();
  };
  function renderLista() {
    const ativos = S.clientes.filter((c) => c.ativo !== false), inativos = S.clientes.filter((c) => c.ativo === false);
    const card = (c) => {
      const ms = mesesDe(c.id), ultimo = ms[ms.length - 1], st = ultimo ? statusDe(ultimo) : null, rr = ultimo && resumoResp(ultimo);
      const todos = mesesContrato(c), idx = todos.indexOf(mesHoje());
      return `<div class="ges-card" onclick="Gestao.cliente('${esc(c.id)}')">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
          <div><div style="font-weight:700;font-size:15px">${esc(c.nome)}</div><div style="color:var(--text-muted);font-size:12px">${esc(c.plano || '')}${c.cidade ? ' · ' + esc(c.cidade) : ''}</div></div>
          ${st ? `<span class="ges-pill" style="color:${st.c}">${st.l}</span>` : ''}</div>
        <div style="color:var(--text-secondary);font-size:12.5px">${c.inicio && c.fim && todos.length ? `Contrato ${esc(nomeMes(todos[0], true))} a ${esc(nomeMes(todos[todos.length - 1], true))}${idx >= 0 ? ` · mês ${idx + 1} de ${todos.length}` : ''}` : 'Contrato a definir'}${c.diaVencimento ? ' · vence dia ' + esc(c.diaVencimento) : ''}</div>
        ${ultimo ? `<div style="font-size:12.5px">${esc(nomeMes(ultimo.mes))}: ${((ultimo.dados || {}).postagens || []).length} postagens${rr ? ` · <span style="color:var(--green)">✓ ${rr.ok}</span> · <span style="color:var(--yellow)">✎ ${rr.aj}</span>` : ''}</div>` : '<div style="font-size:12.5px;color:var(--text-muted)">Nenhum mês ainda</div>'}
      </div>`;
    };
    $('main-content').innerHTML = `<div class="page-wrap">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:18px">
        <div><h2 style="margin:0;font-size:20px">Gestão Mensal do Google</h2>
        <div style="color:var(--text-secondary);font-size:13px;margin-top:4px">Clientes recorrentes. Cada mês tem as postagens para aprovar, as métricas do perfil e o trabalho feito. O cliente aprova pelo link.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <label class="btn btn-ghost" style="cursor:pointer"><i class="bi bi-upload"></i> Importar mês do Claude (.json)<input type="file" accept=".json,application/json" style="display:none" onchange="Gestao.importar(this.files[0]);this.value=''"></label>
          <label class="btn btn-ghost" style="cursor:pointer"><i class="bi bi-people"></i> Importar cadastro (.json)<input type="file" accept=".json,application/json" style="display:none" onchange="Gestao.importarCadastro(this.files[0]);this.value=''"></label>
          <button class="btn btn-primary" onclick="Gestao.novoCliente()"><i class="bi bi-plus-lg"></i> Novo cliente</button>
        </div>
      </div>
      ${ativos.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px">${ativos.map(card).join('')}</div>` : `<div style="border:1px dashed var(--border-bright);border-radius:var(--radius-lg);padding:40px 20px;text-align:center;color:var(--text-secondary)"><div style="font-size:30px"><i class="bi bi-arrow-repeat"></i></div><p>Nenhum cliente de gestão mensal ainda.</p><p style="font-size:13px">Importe o mês que o Claude gerou (ele cria o cliente junto) ou cadastre um cliente.</p></div>`}
      ${inativos.length ? `<div style="margin-top:22px;font-weight:600;color:var(--text-secondary);font-size:13px">Encerrados</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin-top:8px;opacity:.7">${inativos.map(card).join('')}</div>` : ''}
      ${cronograma()}
      <div id="ges-progresso" style="margin-top:14px;color:var(--text-secondary);font-size:13px"></div>
    </div>`;
  }

  // Cronograma: todas as postagens dos clientes ativos, por data de entrada no Google
  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const diaSem = (d) => { const x = new Date(d + 'T12:00:00'); return isNaN(x) ? '' : DIAS[x.getDay()]; };
  const ST_COR = { 'para-aprovar': 'var(--text-muted)', aprovado: 'var(--green)', ajustar: 'var(--yellow)', agendado: 'var(--accent)', publicado: 'var(--blue)' };
  function cronograma() {
    const hoje = new Date().toISOString().slice(0, 10);
    const ativos = Object.fromEntries(S.clientes.filter((c) => c.ativo !== false).map((c) => [c.id, c]));
    const linhasC = [];
    S.meses.forEach((m) => { const c = ativos[m.clienteId]; if (!c) return; ((m.dados || {}).postagens || []).forEach((p) => linhasC.push({ c, m, p })); });
    if (!linhasC.length) return '';
    linhasC.sort((a, b) => String(a.p.data || '9').localeCompare(String(b.p.data || '9')) || String(a.c.nome).localeCompare(String(b.c.nome)));
    const corte = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 10);
    const vis = S.cronoTudo ? linhasC : linhasC.filter((x) => !x.p.data || x.p.data >= corte);
    const nomeSt = Object.fromEntries(ST_POST);
    const rows = vis.map(({ c, m, p }) => {
      const atrasada = p.programarEm && p.programarEm < hoje && !['agendado', 'publicado'].includes(p.status);
      return `<tr style="cursor:pointer" onclick="Gestao.cliente('${esc(c.id)}','${esc(m.mes)}')"><td style="padding:7px 8px;border-top:1px solid var(--border);white-space:nowrap;font-weight:600">${p.data ? diaSem(p.data) + ' ' + esc(dataBR(p.data)) : 'sem data'}${p.horario ? ' <span style="color:var(--text-muted);font-weight:400">' + esc(p.horario) + '</span>' : ''}</td><td style="padding:7px 8px;border-top:1px solid var(--border)">${esc(c.nome)}</td><td style="padding:7px 8px;border-top:1px solid var(--border)"><b style="color:var(--blue)">${esc(p.id || '')}</b> ${esc(p.titulo || 'a definir')}</td><td style="padding:7px 8px;border-top:1px solid var(--border);white-space:nowrap;color:${atrasada ? 'var(--red)' : 'var(--text-secondary)'}">${p.programarEm ? esc(dataBR(p.programarEm)) + (atrasada ? ' (atrasada)' : '') : '—'}</td><td style="padding:7px 8px;border-top:1px solid var(--border);white-space:nowrap;color:${ST_COR[p.status] || 'var(--text-muted)'};font-weight:600">${esc(nomeSt[p.status] || 'Para aprovar')}</td></tr>`;
    }).join('');
    return `<div style="margin-top:22px;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-lg);padding:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><div><div style="font-weight:700">Cronograma de postagens</div><div style="font-size:12px;color:var(--text-secondary)">Todas as postagens dos clientes ativos, pela data em que entram no Google. Clique para abrir o mês.</div></div><button class="btn btn-ghost" style="font-size:11.5px;padding:4px 9px" onclick="Gestao.cronoTudo()">${S.cronoTudo ? 'Só as próximas' : 'Mostrar as antigas'}</button></div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="text-align:left;color:var(--text-muted);font-size:11.5px"><th style="padding:6px 8px">Entra no Google</th><th style="padding:6px 8px">Cliente</th><th style="padding:6px 8px">Postagem</th><th style="padding:6px 8px">Programar em</th><th style="padding:6px 8px">Situação</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  G.cronoTudo = () => { S.cronoTudo = !S.cronoTudo; renderLista(); };

  const clienteVazio = (nome) => ({ nome: nome || '', responsavel: '', cidade: '', nicho: '', perfilId: '', gmnPerfilId: '', plano: 'Gestão mensal', valor: '', inicio: '', fim: '', diaVencimento: '', whatsapp: '', entregaveis: [], ativo: true, observacoes: '' });
  G.novoCliente = async () => {
    const nome = prompt('Nome do cliente:'); if (!nome) return;
    let id = slug(nome); if (!id) return;
    if (S.clientes.some((c) => c.id === id)) id += '-' + genId(4).toLowerCase();
    await window.dbSet(COL, id, { ...clienteVazio(nome.trim()), createdAt: new Date().toISOString() });
    await carregar(); S.editandoCliente = true; G.cliente(id);
  };

  /* ── Importar mês do Claude ─────────────────────────────────────────────── */
  G.importar = async (file) => {
    if (!file) return;
    const prog = (t) => { const el = $('ges-progresso') || $('ges-msg'); if (el) el.textContent = t; };
    try {
      prog('Lendo o arquivo…');
      const dados = JSON.parse(await file.text());
      if (!dados.mes || !/^\d{4}-\d{2}$/.test(dados.mes)) throw new Error('O arquivo não tem o campo "mes" (AAAA-MM).');
      const c = dados.cliente || {};
      const cid = c.id || slug(c.nome);
      if (!cid) throw new Error('O arquivo não tem cliente.id nem cliente.nome.');
      if (!S.clientes.length) await carregar();
      let cliente = S.clientes.find((x) => x.id === cid);
      const campos = ['nome', 'responsavel', 'cidade', 'nicho', 'perfilId', 'plano', 'valor', 'inicio', 'fim', 'diaVencimento', 'whatsapp', 'entregaveis'];
      if (!cliente) {
        cliente = { ...clienteVazio(c.nome), createdAt: new Date().toISOString() };
        campos.forEach((k) => { if (c[k] != null && c[k] !== '') cliente[k] = c[k]; });
        const nm = (c.nome || '').toLowerCase(), pf = S.perfis.find((p) => nm && (p.nome || '').toLowerCase().includes(nm.split(' ')[0]));
        if (pf) cliente.gmnPerfilId = pf.id;
        await window.dbSet(COL, cid, cliente);
      } else {
        // completa só o que estiver vazio no cadastro (o cadastro do Hub manda)
        let mudou = false; campos.forEach((k) => { const vazio = cliente[k] == null || cliente[k] === '' || (Array.isArray(cliente[k]) && !cliente[k].length); if (vazio && c[k] != null && c[k] !== '') { cliente[k] = c[k]; mudou = true; } });
        if (mudou) { const { id, ...r } = cliente; await window.dbSet(COL, cid, r); }
      }
      const mid = cid + '_' + dados.mes;
      const existente = await window.dbGet(MES, mid).catch(() => null);
      if (existente && !confirm(`Já existe ${nomeMes(dados.mes)} para ${cliente.nome}. Trocar os dados pelo arquivo? O link do cliente continua o mesmo.`)) { prog(''); return; }
      await guardarImagens(dados, mid, prog);
      delete dados.evolucao;
      (dados.postagens || []).forEach((p, i) => { if (!p.id) p.id = 'P' + (i + 1); if (!p.status) p.status = 'para-aprovar'; });
      await window.dbSet(MES, mid, { clienteId: cid, mes: dados.mes, status: (existente && existente.status) || 'producao', token: (existente && existente.token) || '', publicadoEm: (existente && existente.publicadoEm) || '', naoPublicado: !!(existente && existente.token), dados, origem: 'claude', createdAt: (existente && existente.createdAt) || new Date().toISOString() });
      prog('');
      toast('Mês importado!');
      await carregar();
      S.aba = 'resumo';
      await G.cliente(cid, dados.mes);
    } catch (e) { console.error(e); prog(''); alert('Não consegui importar: ' + e.message); }
  };

  // Cadastro em lote: { clientes: [{ id, nome, ... }], meses: [{ clienteId, mes, dados }] }
  // Cliente existente: só completa campos vazios. Mês existente: só entra se ainda não existir.
  G.importarCadastro = async (pacote) => {
    if (pacote instanceof Blob) pacote = JSON.parse(await pacote.text());
    if (!S.clientes.length) await carregar();
    const campos = ['nome', 'responsavel', 'cidade', 'nicho', 'perfilId', 'plano', 'valor', 'inicio', 'fim', 'diaVencimento', 'whatsapp', 'entregaveis', 'instagram', 'site', 'observacoes', 'chat'];
    let nc = 0, nm = 0;
    for (const c of pacote.clientes || []) {
      const id = c.id || slug(c.nome); if (!id) continue;
      const atual = S.clientes.find((x) => x.id === id);
      if (!atual) { const novo = { ...clienteVazio(c.nome), createdAt: new Date().toISOString() }; campos.forEach((k) => { if (c[k] != null && c[k] !== '') novo[k] = c[k]; }); await window.dbSet(COL, id, novo); nc++; }
      else { let mud = false; campos.forEach((k) => { const vazio = atual[k] == null || atual[k] === '' || (Array.isArray(atual[k]) && !atual[k].length); if (vazio && c[k] != null && c[k] !== '') { atual[k] = c[k]; mud = true; } }); if (mud) { const { id: _i, ...r } = atual; await window.dbSet(COL, id, r); } }
    }
    for (const m of pacote.meses || []) {
      const mid = m.clienteId + '_' + m.mes;
      if (await window.dbGet(MES, mid).catch(() => null)) continue;
      await window.dbSet(MES, mid, { clienteId: m.clienteId, mes: m.mes, status: 'producao', token: '', dados: m.dados, createdAt: new Date().toISOString() }); nm++;
    }
    await carregar(); renderLista();
    toast(nc + ' clientes e ' + nm + ' meses cadastrados');
    return { clientes: nc, meses: nm };
  };

  /* ── Painel do cliente ──────────────────────────────────────────────────── */
  G.cliente = async (cid, mes) => {
    if (S.sujo) await G.salvar(true);
    if (!S.clientes.length) await carregar();
    const c = S.clientes.find((x) => x.id === cid);
    if (!c) { toast('Cliente não encontrado'); return G.abrir(); }
    S.cliente = c;
    const ms = mesesDe(cid);
    const alvo = mes || (ms.find((m) => m.mes === mesHoje()) || ms[ms.length - 1] || {}).mes || null;
    S.mes = null;
    if (alvo) {
      const m = await window.dbGet(MES, cid + '_' + alvo).catch(() => null);
      if (m) { S.mes = m; await precarregar(m.dados); if (m.token) S.respostas[m.token] = await window.dbGet(RESP, m.token).catch(() => null); }
      else S.mesVazio = alvo;
    }
    S.sujo = false;
    renderCliente();
  };

  function evolucaoDe(cid) {
    return mesesDe(cid).map((m) => {
      const itens = {}; (((m.dados || {}).metricas || {}).itens || []).forEach((k) => { if (k.id && k.valor !== '' && k.valor != null) itens[k.id] = k.valor; });
      return { mes: m.mes, titulo: (m.dados || {}).titulo || nomeMes(m.mes), itens };
    });
  }

  function painelEvolucao(cid) {
    const evo = evolucaoDe(cid).filter((e) => Object.keys(e.itens).length);
    if (!evo.length) return '';
    const ids = METRICAS_PADRAO.map((x) => x[0]).filter((id) => evo.some((e) => e.itens[id] != null));
    if (!ids.length) return '';
    const nome = Object.fromEntries(METRICAS_PADRAO);
    return `<div style="overflow-x:auto;margin-bottom:14px"><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="color:var(--text-muted);text-align:left"><th style="padding:6px 8px">Métrica</th>${evo.map((e) => `<th style="padding:6px 8px">${esc(nomeMes(e.mes, true))}</th>`).join('')}</tr></thead><tbody>${ids.map((id) => `<tr><td style="padding:6px 8px;border-top:1px solid var(--border)">${esc(nome[id] || id)}</td>${evo.map((e, i) => { const v = e.itens[id], a = i ? evo[i - 1].itens[id] : null; const d = v != null && a ? Math.round((v - a) / a * 100) : null; return `<td style="padding:6px 8px;border-top:1px solid var(--border);font-weight:600">${v == null ? '—' : Number(v).toLocaleString('pt-BR')}${d != null ? ` <span style="font-weight:500;font-size:11px;color:${d >= 0 ? 'var(--green)' : 'var(--red)'}">${d > 0 ? '+' : ''}${d}%</span>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function renderCliente() {
    const c = S.cliente, m = S.mes, ms = mesesDe(c.id), todos = mesesContrato(c);
    const perfil = S.perfis.find((p) => p.id === c.gmnPerfilId);
    const chips = todos.map((mm) => {
      const doc = ms.find((x) => x.mes === mm), st = doc ? statusDe(doc) : null, on = (m && m.mes === mm) || (!m && S.mesVazio === mm);
      return `<button class="ges-mes ${on ? 'on' : ''} ${doc ? '' : 'vazio'}" onclick="Gestao.cliente('${esc(c.id)}','${mm}')"><b>${esc(nomeMes(mm))}</b><span style="color:${st ? st.c : 'var(--text-muted)'}">${st ? st.l : 'não criado'}</span></button>`;
    }).join('');
    const info = [c.plano, c.valor && ('R$ ' + c.valor), c.diaVencimento && ('vence dia ' + c.diaVencimento), c.inicio && c.fim && (dataBR(c.inicio) + ' a ' + dataBR(c.fim))].filter(Boolean).map(esc).join(' · ');
    $('main-content').innerHTML = `<div class="page-wrap" id="ges-editor">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:10px;min-width:0"><button class="btn btn-ghost" onclick="Gestao.voltar()"><i class="bi bi-arrow-left"></i></button>
          <div style="min-width:0"><div style="font-weight:700;font-size:18px">${esc(c.nome)}</div><div style="font-size:12px;color:var(--text-secondary)">${info || 'Contrato sem dados'}${perfil ? ' · <i class="bi bi-geo-alt"></i> ' + esc(perfil.nome) : ''}</div></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-ghost" onclick="Gestao.toggleCliente()"><i class="bi bi-pencil"></i> Dados do contrato</button>
          ${c.perfilId ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="https://www.google.com/local/business/${esc(c.perfilId)}/promote/updates"><i class="bi bi-google"></i> Postagens no Google</a>` : ''}
          <label class="btn btn-ghost" style="cursor:pointer"><i class="bi bi-upload"></i> Importar mês (.json)<input type="file" accept=".json,application/json" style="display:none" onchange="Gestao.importar(this.files[0]);this.value=''"></label>
        </div>
      </div>
      <div id="ges-msg" style="color:var(--text-secondary);font-size:13px"></div>
      ${S.editandoCliente ? formCliente() : ''}
      <div class="ges-meses" style="margin:6px 0 14px">${chips || '<span style="color:var(--text-muted);font-size:13px">Defina início e fim do contrato para ver os meses.</span>'}</div>
      ${painelEvolucao(c.id)}
      ${m ? editorMes() : `<div style="border:1px dashed var(--border-bright);border-radius:var(--radius-lg);padding:30px 20px;text-align:center;color:var(--text-secondary)"><p>${S.mesVazio ? esc(nomeMes(S.mesVazio)) + ' ainda não foi criado.' : 'Escolha um mês.'}</p><p style="font-size:13px">Peça no chat do cliente: “monta a gestão de ${esc(S.mesVazio ? nomeMes(S.mesVazio).toLowerCase() : 'este mês')}” e importe o arquivo, ou comece em branco.</p>${S.mesVazio ? `<button class="btn btn-primary" onclick="Gestao.novoMes('${S.mesVazio}')"><i class="bi bi-plus-lg"></i> Criar ${esc(nomeMes(S.mesVazio))} em branco</button>` : ''}</div>`}
      <div id="ges-previa-wrap" style="display:none;position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.7);padding:20px"><div style="height:100%;max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;color:#fff"><b>Prévia: é assim que o cliente vê</b><button class="btn btn-ghost" onclick="document.getElementById('ges-previa-wrap').style.display='none'">Fechar</button></div><iframe id="ges-previa" style="flex:1;border:0;border-radius:12px;background:#05030d;width:100%"></iframe></div></div>
    </div>`;
  }

  function formCliente() {
    const c = S.cliente;
    const f = (k, l, o = {}) => `<label style="display:block;margin-bottom:10px;flex:${o.w || 1};min-width:${o.min || 150}px"><span style="display:block;font-size:11.5px;color:var(--text-secondary);margin-bottom:3px">${l}</span>${o.area ? `<textarea class="form-input" data-c="${k}" data-k="${o.lines ? 'lines' : 'text'}" rows="${o.rows || 3}" style="width:100%">${esc(Array.isArray(c[k]) ? c[k].join('\n') : c[k] || '')}</textarea>` : `<input class="form-input" data-c="${k}" ${o.type ? `type="${o.type}"` : ''} value="${esc(c[k] || '')}" style="width:100%">`}</label>`;
    const row = (...h) => `<div style="display:flex;gap:10px;flex-wrap:wrap">${h.join('')}</div>`;
    return `<div style="background:var(--bg-card);border:1px solid var(--border-bright);border-radius:var(--radius-lg);padding:16px;margin-bottom:14px">
      <div style="font-weight:700;margin-bottom:10px">Dados do contrato</div>
      ${row(f('nome', 'Nome do cliente', { w: 2 }), f('responsavel', 'Responsável'), f('cidade', 'Cidade'))}
      ${row(f('nicho', 'Nicho', { w: 2 }), f('plano', 'Plano'), f('valor', 'Valor mensal (R$)'))}
      ${row(f('inicio', 'Início', { type: 'date' }), f('fim', 'Último mês (vencimento)', { type: 'date' }), f('diaVencimento', 'Dia do vencimento'), f('whatsapp', 'WhatsApp do cliente (55...)'))}
      ${row(f('perfilId', 'Id do perfil no Google (business/…)', { w: 2 }), `<label style="flex:2;min-width:200px;margin-bottom:10px"><span style="display:block;font-size:11.5px;color:var(--text-secondary);margin-bottom:3px">Perfil no GMN Hub</span><select class="form-input" data-c="gmnPerfilId" style="width:100%"><option value="">— nenhum —</option>${S.perfis.map((p) => `<option value="${esc(p.id)}" ${p.id === c.gmnPerfilId ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select></label>`)}
      ${row(f('instagram', 'Instagram (de onde vêm os conteúdos)', { w: 2 }), f('site', 'Site'), f('chat', 'Chat do Claude deste cliente'))}
      ${f('entregaveis', 'O que o plano inclui todo mês (um por linha, aparece para o cliente)', { area: true, lines: true, rows: 3 })}
      ${f('observacoes', 'Observações internas', { area: true, rows: 2 })}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn btn-primary" onclick="Gestao.salvarCliente()"><i class="bi bi-save"></i> Salvar contrato</button>
      <label style="font-size:12.5px;color:var(--text-secondary)"><input type="checkbox" ${c.ativo === false ? '' : 'checked'} onchange="Gestao.setCliente('ativo',this.checked)"> Gestão ativa</label>
      <button class="btn btn-ghost" style="margin-left:auto" onclick="Gestao.apagarCliente()"><i class="bi bi-trash"></i> Apagar cliente</button></div></div>`;
  }
  G.toggleCliente = () => { S.editandoCliente = !S.editandoCliente; renderCliente(); };
  G.setCliente = (k, v) => { S.cliente[k] = v; };
  G.salvarCliente = async () => {
    document.querySelectorAll('#ges-editor [data-c]').forEach((el) => { const k = el.dataset.c; S.cliente[k] = el.dataset.k === 'lines' ? el.value.split('\n').map((x) => x.trim()).filter(Boolean) : el.value.trim(); });
    const { id, ...r } = S.cliente; r.updatedAt = new Date().toISOString();
    await window.dbSet(COL, id, r); toast('Contrato salvo'); S.editandoCliente = false; await carregar(); G.cliente(id, S.mes && S.mes.mes);
  };
  G.apagarCliente = async () => {
    const c = S.cliente, ms = mesesDe(c.id);
    if (!confirm(`Apagar ${c.nome} e os ${ms.length} meses dele? Os links do cliente param de funcionar. Não dá para desfazer.`)) return;
    for (const m of ms) await apagarMes(m);
    await window.dbRemove(COL, c.id); toast('Cliente apagado'); G.abrir();
  };
  G.novoMes = async (mes) => {
    const c = S.cliente, mid = c.id + '_' + mes;
    const dados = { tipo: 'gestao-mensal', cliente: { id: c.id }, mes, titulo: nomeMes(mes), resumo: '', foco: [], metricas: { periodo: '', fonte: 'Painel do Perfil da Empresa (Desempenho)', itens: METRICAS_PADRAO.map(([id, label]) => ({ id, label, valor: '', anterior: '' })), termos: [], plataformas: [], prints: [] }, perfil: {}, trabalho: [], postagens: [], historico: [], proximos: [], observacoes: '' };
    // traz o "anterior" das métricas do mês passado
    const ant = mesesDe(c.id).filter((m) => m.mes < mes).pop();
    if (ant) { const iv = {}; (((ant.dados || {}).metricas || {}).itens || []).forEach((k) => { iv[k.id] = k.valor; }); dados.metricas.itens.forEach((k) => { if (iv[k.id] != null) k.anterior = iv[k.id]; }); }
    await window.dbSet(MES, mid, { clienteId: c.id, mes, status: 'producao', token: '', dados, createdAt: new Date().toISOString() });
    await carregar(); S.aba = 'resumo'; G.cliente(c.id, mes);
  };

  /* ── Editor do mês ──────────────────────────────────────────────────────── */
  const campo = (p, label, opt = {}) => {
    const v = getP(S.mes.dados, p), val = Array.isArray(v) ? v.join('\n') : (v ?? '');
    const kind = opt.lines ? 'lines' : opt.num ? 'num' : 'text';
    const inp = opt.area || opt.lines ? `<textarea class="form-input" data-p="${p}" data-k="${kind}" rows="${opt.rows || 3}" style="width:100%;resize:vertical">${esc(val)}</textarea>` : `<input class="form-input" data-p="${p}" data-k="${kind}" ${opt.type ? `type="${opt.type}"` : ''} value="${esc(val)}" style="width:100%">`;
    return `<label style="display:block;margin-bottom:10px;flex:${opt.w || 1};min-width:${opt.min || 140}px"><span style="display:block;font-size:11.5px;color:var(--text-secondary);margin-bottom:3px">${label}${opt.lines ? ' <span style="color:var(--text-muted)">(um por linha)</span>' : ''}</span>${inp}${opt.dica ? `<span style="display:block;font-size:11px;color:var(--text-muted);margin-top:2px">${opt.dica}</span>` : ''}</label>`;
  };
  const linha = (...h) => `<div style="display:flex;gap:10px;flex-wrap:wrap">${h.join('')}</div>`;
  const bloco = (t, corpo, extra = '') => `<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-lg);padding:16px;margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap"><div style="font-weight:700">${t}</div><div>${extra}</div></div>${corpo}</div>`;
  const btnMini = (txt, on, cls = 'btn-ghost') => `<button class="btn ${cls}" style="font-size:11.5px;padding:4px 9px" onclick="${on}">${txt}</button>`;
  const upload = (on, txt = 'Arte', multi = false) => `<label class="btn btn-ghost" style="font-size:11.5px;padding:4px 9px;cursor:pointer"><i class="bi bi-image"></i> ${txt}<input type="file" accept="image/*" ${multi ? 'multiple' : ''} style="display:none" onchange="${on}"></label>`;
  function linhas(path, cols, opt = {}) {
    const arr = getP(S.mes.dados, path) || [];
    return arr.map((row, i) => `<div style="display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--border)">
      ${opt.img ? `<div style="display:flex;flex-direction:column;gap:4px;align-items:center">${thumb(row[opt.img], opt.ih || 64, opt.iw)}${upload(`Gestao.uploadPara('${path}.${i}.${opt.img}', this.files[0])`, opt.imgTxt || 'Imagem')}</div>` : ''}
      <div style="flex:1;display:flex;gap:8px;flex-wrap:wrap">${cols.map((c) => {
        const p = `${path}.${i}.${c.k}`, v = Array.isArray(row[c.k]) ? row[c.k].join(', ') : (row[c.k] ?? '');
        const lab = `<span style="font-size:11px;color:var(--text-muted)">${c.l}</span>`;
        if (c.sel) return `<label style="flex:${c.w || 1};min-width:${c.min || 120}px">${lab}<select class="form-input" data-p="${p}" data-k="text" style="width:100%">${c.sel.map((o) => `<option value="${o[0]}" ${o[0] === v ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>`;
        if (c.area) return `<label style="flex:${c.w || 1};min-width:${c.min || 140}px">${lab}<textarea class="form-input" data-p="${p}" data-k="${c.csv ? 'csv' : 'text'}" rows="${c.rows || 2}" style="width:100%;resize:vertical">${esc(v)}</textarea></label>`;
        return `<label style="flex:${c.w || 1};min-width:${c.min || 140}px">${lab}<span style="display:flex;gap:6px"><input class="form-input" data-p="${p}" data-k="${c.num ? 'num' : c.csv ? 'csv' : 'text'}" ${c.type ? `type="${c.type}"` : ''} value="${esc(v)}" style="width:100%">${c.copiar ? btnMini('<i class="bi bi-clipboard"></i>', `event.preventDefault();Gestao.copiar(this.parentNode.querySelector('input').value)`) : ''}</span></label>`;
      }).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:3px">${btnMini('↑', `Gestao.mover('${path}',${i},-1)`)}${btnMini('↓', `Gestao.mover('${path}',${i},1)`)}${btnMini('<i class="bi bi-trash"></i>', `Gestao.remover('${path}',${i})`)}</div>
    </div>`).join('') + `<div style="margin-top:8px">${btnMini('<i class="bi bi-plus"></i> ' + (opt.add || 'Adicionar'), `Gestao.adicionar('${path}')`)}</div>`;
  }
  const NOVOS = {
    postagens: () => { const n = (S.mes.dados.postagens || []).length + 1; return { id: 'P' + n, data: '', horario: '09:00', programarEm: '', titulo: '', objetivo: '', img: '', texto: '', botao: 'Saiba mais', link: S.cliente.whatsapp ? `https://wa.me/${S.cliente.whatsapp}?text=${encodeURIComponent('Olá! Vim pelo Google e vi a publicação sobre ')}` : '', palavras: [], status: 'para-aprovar' }; },
    'metricas.itens': () => ({ id: '', label: '', valor: '', anterior: '' }), 'metricas.termos': () => ({ termo: '', valor: '' }), 'metricas.plataformas': () => ({ label: '', valor: '' }), 'metricas.prints': () => ({ img: '', titulo: '' }),
    trabalho: () => ({ data: new Date().toISOString().slice(0, 10), tipo: 'outro', titulo: '', detalhe: '' }), historico: () => ({ data: '', titulo: '', texto: '', img: '' }),
  };

  function abaResumo() {
    return bloco('O mês', campo('titulo', 'Título do mês') +
      campo('resumo', 'Resumo (aparece no topo para o cliente)', { area: true, rows: 3 }) + campo('foco', 'Foco do mês', { lines: true, rows: 3 })) +
      bloco('Números do perfil no mês', linha(campo('perfil.fotosNoMes', 'Fotos e vídeos subidos no mês', { num: true }), campo('perfil.fotos', 'Fotos no perfil (total)', { num: true }), campo('perfil.postagensNoMes', 'Postagens no mês', { num: true }), campo('perfil.postagens', 'Postagens (total)', { num: true })) +
        linha(campo('perfil.nota', 'Nota', { num: true }), campo('perfil.avaliacoes', 'Avaliações (total)', { num: true }), campo('perfil.avaliacoesNovas', 'Avaliações novas', { num: true }), campo('perfil.respondidas', 'Respondidas no mês', { num: true }))) +
      bloco('Próximo mês', campo('proximos', 'O que vem a seguir', { lines: true, rows: 3 }) + campo('observacoes', 'Recado para o cliente (opcional)', { area: true, rows: 2 })) +
      bloco('Este mês', `<div style="display:flex;gap:10px;flex-wrap:wrap"><label style="flex:1;min-width:200px"><span style="display:block;font-size:11.5px;color:var(--text-secondary);margin-bottom:3px">Etapa</span><select class="form-input" style="width:100%" onchange="Gestao.setRoot('status',this.value)">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === (S.mes.status || 'producao') ? 'selected' : ''}>${v.l}</option>`).join('')}</select></label></div><div style="margin-top:10px">${btnMini('<i class="bi bi-trash"></i> Apagar este mês', 'Gestao.apagarMes()')}</div>`);
  }
  function abaPostagens() {
    const ps = S.mes.dados.postagens || [];
    const resp = (S.mes.token && S.respostas[S.mes.token]) || {};
    const resumo = ps.length ? `<div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:6px">${ps.map((p, i) => { const s = ((resp.respostas || {})[p.id || 'P' + (i + 1)] || {}).st; return `<span style="margin-right:12px"><b>${esc(p.id)}</b> ${esc(p.data ? dataBR(p.data) : 'sem data')} ${s === 'ok' ? '<span style="color:var(--green)">✓ cliente aprovou</span>' : s === 'aj' ? '<span style="color:var(--yellow)">✎ cliente pediu ajuste</span>' : ''}</span>`; }).join('')}</div>` : '';
    return bloco('Postagens do mês (arte, legenda e botão)', resumo + linhas('postagens', [
      { k: 'id', l: 'Código', w: '0 0 70px', min: 70 }, { k: 'data', l: 'Data', type: 'date', min: 130 }, { k: 'horario', l: 'Horário', min: 80, w: '0 0 90px' }, { k: 'programarEm', l: 'Programar no Google em', type: 'date', min: 130 }, { k: 'status', l: 'Situação', sel: ST_POST },
      { k: 'titulo', l: 'Título', w: 3 }, { k: 'objetivo', l: 'Por que esta postagem (aparece para o cliente)', w: 4, area: true },
      { k: 'texto', l: 'Legenda para o Google', w: 6, area: true, rows: 5 }, { k: 'botao', l: 'Botão' }, { k: 'link', l: 'Link do botão (WhatsApp)', w: 4, copiar: true }, { k: 'palavras', l: 'Palavras-chave (separadas por vírgula)', w: 4, csv: true },
    ], { img: 'img', ih: 108, iw: 150, imgTxt: 'Arte', add: 'Nova postagem' }));
  }
  function abaMetricas() {
    return bloco('Período', linha(campo('metricas.periodo', 'Período (como o Google mostra)', { w: 2 }), campo('metricas.fonte', 'Fonte', { w: 2 }))) +
      bloco('Números do painel', '<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">Nunca preencher sem ver no painel. O que não aparecer, deixe vazio. “Anterior” = mesmo número no mês passado (mostra a variação).</div>' + linhas('metricas.itens', [{ k: 'id', l: 'Código', min: 110 }, { k: 'label', l: 'Nome para o cliente', w: 3 }, { k: 'valor', l: 'Este mês', num: true, min: 90 }, { k: 'anterior', l: 'Mês anterior', num: true, min: 90 }], { add: 'Adicionar métrica' })) +
      bloco('Termos de busca', linhas('metricas.termos', [{ k: 'termo', l: 'Termo', w: 3 }, { k: 'valor', l: 'Buscas', num: true }], { add: 'Adicionar termo' })) +
      bloco('Plataformas e aparelhos', linhas('metricas.plataformas', [{ k: 'label', l: 'Onde', w: 3 }, { k: 'valor', l: 'Pessoas', num: true }], { add: 'Adicionar linha' })) +
      bloco('Prints do painel', linhas('metricas.prints', [{ k: 'titulo', l: 'Título', w: 3 }], { img: 'img', ih: 70, iw: 110, imgTxt: 'Print', add: 'Adicionar print' }), upload("Gestao.uploadVarios('metricas.prints', this.files)", 'Enviar vários prints', true));
  }
  function abaTrabalho() {
    return bloco('Trabalho feito no perfil este mês', linhas('trabalho', [{ k: 'data', l: 'Data', type: 'date', min: 130 }, { k: 'tipo', l: 'Tipo', sel: TIPOS }, { k: 'titulo', l: 'O que foi feito', w: 3 }, { k: 'detalhe', l: 'Detalhe (opcional)', w: 4, area: true }], { add: 'Registrar trabalho' }));
  }
  function abaHistorico() {
    return bloco('Postagens que já estão no ar', linhas('historico', [{ k: 'data', l: 'Data', type: 'date', min: 130 }, { k: 'titulo', l: 'Título', w: 3 }, { k: 'texto', l: 'Texto', w: 5, area: true }], { img: 'img', ih: 70, iw: 98, imgTxt: 'Imagem', add: 'Adicionar postagem antiga' }));
  }
  function abaRespostas() {
    const m = S.mes, resp = m.token && S.respostas[m.token];
    if (!m.token) return bloco('Respostas do cliente', '<div style="color:var(--text-secondary);font-size:13px">O mês ainda não foi enviado. Use “Gerar link do cliente” no topo.</div>');
    if (!resp) return bloco('Respostas do cliente', `<div style="color:var(--text-secondary);font-size:13px">O cliente ainda não respondeu. Link: <a href="${esc(linkCliente(m.token))}" target="_blank" rel="noopener">${esc(linkCliente(m.token))}</a></div>`, btnMini('<i class="bi bi-arrow-clockwise"></i> Atualizar', 'Gestao.recarregarRespostas()'));
    const rows = (m.dados.postagens || []).map((p, i) => {
      const code = p.id || 'P' + (i + 1), s = (resp.respostas || {})[code] || {};
      const st = s.st === 'ok' ? '<span style="color:var(--green);font-weight:700">✓ Aprovado</span>' : s.st === 'aj' ? '<span style="color:var(--yellow);font-weight:700">✎ Ajustar</span>' : '<span style="color:var(--text-muted)">Sem resposta</span>';
      return `<tr><td style="padding:8px;border-top:1px solid var(--border);font-weight:700;color:var(--blue)">${esc(code)}</td><td style="padding:8px;border-top:1px solid var(--border)">${esc(p.titulo)}<div style="font-size:11.5px;color:var(--text-muted)">${esc(p.data ? dataBR(p.data) : '')}</div></td><td style="padding:8px;border-top:1px solid var(--border);white-space:nowrap">${st}</td><td style="padding:8px;border-top:1px solid var(--border);white-space:pre-wrap">${esc(s.nota || '')}</td></tr>`;
    }).join('');
    return bloco('Respostas do cliente', `<div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px">${resp.enviado ? `<b style="color:var(--green)">Enviado pelo cliente em ${fmt(resp.enviadoEm)}</b>` : 'O cliente começou a responder, mas ainda não clicou em enviar.'} · última alteração ${fmt(resp.atualizadoEm)}</div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><tbody>${rows}</tbody></table></div>`,
      btnMini('<i class="bi bi-arrow-clockwise"></i> Atualizar', 'Gestao.recarregarRespostas()') + ' ' + btnMini('<i class="bi bi-check2-all"></i> Passar para as postagens', 'Gestao.aplicarRespostas()') + ' ' + btnMini('<i class="bi bi-clipboard"></i> Copiar resumo', 'Gestao.copiarResumo()'));
  }
  function abaJson() {
    return bloco('Dados completos (avançado)', `<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px">Mesmo formato do gestao.json (FORMATO.md). Imagens aparecem como img:&lt;id&gt;.</div><textarea id="ges-json" class="form-input" rows="22" style="width:100%;font-family:var(--mono);font-size:12px">${esc(JSON.stringify(S.mes.dados, null, 2))}</textarea>`,
      btnMini('Aplicar', 'Gestao.aplicarJson()', 'btn-primary') + ' ' + btnMini('<i class="bi bi-download"></i> Baixar .json', 'Gestao.baixarJson()'));
  }

  function editorMes() {
    const m = S.mes, st = statusDe(m), rr = resumoResp(m);
    const corpo = { resumo: abaResumo, postagens: abaPostagens, metricas: abaMetricas, trabalho: abaTrabalho, historico: abaHistorico, respostas: abaRespostas, json: abaJson }[S.aba]();
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:4px 0 10px">
        <div><div style="font-weight:700;font-size:16px">${esc(m.dados.titulo || nomeMes(m.mes))}</div><div style="font-size:12px;color:${st.c}">${st.l}${rr ? ` · ✓ ${rr.ok} · ✎ ${rr.aj} de ${rr.total} postagens` : ''}</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <span id="ges-sujo" style="font-size:12px;color:var(--yellow)">${S.sujo ? 'Alterações não salvas' : ''}</span>
          <button class="btn btn-ghost" onclick="Gestao.verPrevia()"><i class="bi bi-eye"></i> Ver como o cliente</button>
          <button class="btn btn-ghost" onclick="Gestao.salvar()"><i class="bi bi-save"></i> Salvar</button>
          <button class="btn btn-primary" onclick="Gestao.publicar()"><i class="bi bi-send"></i> ${m.token ? 'Atualizar link do cliente' : 'Gerar link do cliente'}</button>
        </div></div>
      ${m.token ? `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--accent-soft);border:1px solid var(--border-bright);border-radius:var(--radius);padding:9px 12px;margin-bottom:12px;font-size:12.5px"><i class="bi bi-link-45deg"></i><span style="overflow-wrap:anywhere;flex:1">${esc(linkCliente(m.token))}</span>${btnMini('Copiar', `Gestao.copiarLink('${esc(m.token)}')`)}<a class="btn btn-ghost" style="font-size:11.5px;padding:4px 9px" target="_blank" rel="noopener" href="${esc(linkCliente(m.token))}">Abrir</a>${m.publicadoEm ? `<span style="color:${m.naoPublicado ? 'var(--yellow)' : 'var(--text-muted)'}">publicado ${fmt(m.publicadoEm)}${m.naoPublicado ? ' · há mudanças que o cliente ainda não vê: clique em “Atualizar link do cliente”' : ''}</span>` : ''}</div>` : ''}
      <div style="display:flex;gap:4px;border-bottom:1px solid var(--border);margin-bottom:14px;overflow-x:auto">${ABAS.map(([k, l]) => `<button onclick="Gestao.aba('${k}')" style="background:none;border:0;border-bottom:2px solid ${S.aba === k ? 'var(--accent)' : 'transparent'};color:${S.aba === k ? 'var(--text-primary)' : 'var(--text-secondary)'};padding:9px 12px;cursor:pointer;font-family:var(--font);font-size:13px;font-weight:600;white-space:nowrap">${l}${k === 'postagens' ? ' (' + (m.dados.postagens || []).length + ')' : ''}</button>`).join('')}</div>
      ${corpo}`;
  }

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!S.mes || !t.closest || !t.closest('#ges-editor') || !t.dataset || !t.dataset.p) return;
    let v = t.value;
    if (t.dataset.k === 'lines') v = v.split('\n').map((x) => x.trim()).filter(Boolean);
    else if (t.dataset.k === 'csv') v = v.split(',').map((x) => x.trim()).filter(Boolean);
    else if (t.dataset.k === 'num') v = v === '' ? '' : (/,/.test(v) ? Number(String(v).replace(/\./g, '').replace(',', '.')) : Number(v));
    setP(S.mes.dados, t.dataset.p, v); marcarSujo();
  });
  document.addEventListener('change', (e) => { const t = e.target; if (t.tagName === 'SELECT' && t.dataset && t.dataset.p && S.mes && t.closest('#ges-editor')) { setP(S.mes.dados, t.dataset.p, t.value); marcarSujo(); } });
  function marcarSujo() { S.sujo = true; if (S.mes && S.mes.token) S.mes.naoPublicado = true; const el = $('ges-sujo'); if (el) el.textContent = 'Alterações não salvas'; clearTimeout(S._auto); S._auto = setTimeout(() => G.salvar(true), 4000); }
  const reRender = () => { const m = document.querySelector('.main'), y = window.scrollY, ym = m ? m.scrollTop : 0; renderCliente(); window.scrollTo(0, y); if (m) m.scrollTop = ym; };

  G.aba = (k) => { S.aba = k; reRender(); };
  G.setRoot = (k, v) => { S.mes[k] = v; marcarSujo(); };
  G.adicionar = (path) => { const a = getP(S.mes.dados, path) || []; a.push((NOVOS[path] || (() => ({})))()); setP(S.mes.dados, path, a); marcarSujo(); reRender(); };
  G.remover = (path, i) => { const a = getP(S.mes.dados, path) || []; if (path === 'postagens' && !confirm('Remover esta postagem?')) return; a.splice(i, 1); marcarSujo(); reRender(); };
  G.mover = (path, i, d) => { const a = getP(S.mes.dados, path) || [], j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; marcarSujo(); reRender(); };
  G.copiar = (t) => { if (!t) return toast('Vazio'); navigator.clipboard.writeText(t).then(() => toast('Copiado!'), () => prompt('Copie:', t)); };
  G.copiarLink = (token) => G.copiar(linkCliente(token));
  G.uploadPara = async (path, file) => { if (!file) return; try { toast('Enviando imagem…'); setP(S.mes.dados, path, await salvarImagem(await lerArquivo(file), S.mes.id)); marcarSujo(); reRender(); } catch (e) { alert('Não consegui enviar: ' + e.message); } };
  G.uploadVarios = async (path, files) => {
    const a = getP(S.mes.dados, path) || [];
    for (const f of Array.from(files || [])) { try { toast('Enviando ' + f.name + '…'); a.push({ img: await salvarImagem(await lerArquivo(f), S.mes.id), titulo: f.name.replace(/\.[^.]+$/, '').replace(/^\d+[\s_-]*/, '') }); } catch (e) { alert('Falhou ' + f.name + ': ' + e.message); } }
    setP(S.mes.dados, path, a); marcarSujo(); reRender();
  };
  G.aplicarJson = () => { try { S.mes.dados = JSON.parse($('ges-json').value); marcarSujo(); toast('Aplicado. Lembre de salvar.'); } catch (e) { alert('JSON inválido: ' + e.message); } };
  G.baixarJson = () => { const b = new Blob([JSON.stringify(S.mes.dados, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gestao-' + S.mes.id + '.json'; a.click(); };

  G.salvar = async (silencioso) => {
    clearTimeout(S._auto);
    if (!S.mes) return;
    const { id, ...rest } = S.mes; rest.updatedAt = new Date().toISOString();
    try {
      await window.dbSet(MES, id, rest);
      const i = S.meses.findIndex((m) => m.id === id); if (i >= 0) S.meses[i] = { ...S.mes, updatedAt: rest.updatedAt };
      S.sujo = false; const el = $('ges-sujo'); if (el) el.textContent = silencioso ? 'Salvo automaticamente' : '';
      if (!silencioso) toast('Mês salvo');
    } catch (e) { console.error(e); alert('Erro ao salvar: ' + e.message); }
  };
  // dados que o cliente vê: o mês + contrato + evolução de todos os meses
  function dadosPublicos() {
    const c = S.cliente, d = JSON.parse(JSON.stringify(S.mes.dados));
    d.cliente = { ...(d.cliente || {}), id: c.id, nome: c.nome, responsavel: c.responsavel, cidade: c.cidade, nicho: c.nicho, plano: c.plano, inicio: c.inicio, fim: c.fim, entregaveis: c.entregaveis || [] };
    d.mes = S.mes.mes;
    d.evolucao = evolucaoDe(c.id).map((e) => (e.mes === S.mes.mes ? { ...e, itens: Object.fromEntries(((d.metricas || {}).itens || []).filter((k) => k.valor !== '' && k.valor != null).map((k) => [k.id, k.valor])) } : e));
    return d;
  }
  G.publicar = async () => {
    const m = S.mes;
    if (!(m.dados.postagens || []).length && !confirm('O mês não tem postagens para aprovar. Gerar o link assim mesmo?')) return;
    if (!m.token) m.token = genId(24);
    const agora = new Date().toISOString();
    try {
      await window.dbSet(PUB, m.token, { tipo: 'gestao-mensal', dados: dadosPublicos(), relatorioId: m.id, publicadoEm: agora });
      m.publicadoEm = agora; m.naoPublicado = false;
      if (!m.status || m.status === 'producao') m.status = 'enviado';
      await G.salvar(true);
      G.copiarLink(m.token); toast('Link do cliente copiado!');
      reRender();
    } catch (e) { console.error(e); alert('Não consegui gerar o link: ' + e.message); }
  };
  G.verPrevia = async () => {
    const dados = await window.RelatorioRender.resolverImagens(dadosPublicos(), (id) => urlImg('img:' + id));
    const wrap = $('ges-previa-wrap'), fr = $('ges-previa');
    wrap.style.display = 'block';
    const envia = (e) => { if (e.origin === location.origin && e.data && e.data.tipo === 'gestao-previa-pronta') { fr.contentWindow.postMessage({ tipo: 'gestao-previa', dados, respostas: (S.respostas[S.mes.token] || {}).respostas }, location.origin); window.removeEventListener('message', envia); } };
    window.addEventListener('message', envia);
    fr.src = 'gestao.html?previa=1&t=' + Date.now();
  };
  G.recarregarRespostas = async () => { if (S.mes.token) S.respostas[S.mes.token] = await window.dbGet(RESP, S.mes.token).catch(() => null); reRender(); };
  G.aplicarRespostas = () => {
    const resp = (S.respostas[S.mes.token] || {}).respostas || {};
    let n = 0;
    (S.mes.dados.postagens || []).forEach((p, i) => { const s = resp[p.id || 'P' + (i + 1)]; if (s && s.st === 'ok' && (!p.status || p.status === 'para-aprovar' || p.status === 'ajustar')) { p.status = 'aprovado'; n++; } else if (s && s.st === 'aj' && p.status !== 'publicado') { p.status = 'ajustar'; n++; } });
    const todas = (S.mes.dados.postagens || []).every((p) => p.status === 'aprovado' || p.status === 'agendado' || p.status === 'publicado');
    if (todas && ['enviado', 'respondido', 'producao'].includes(S.mes.status)) S.mes.status = 'aprovado';
    marcarSujo(); reRender(); toast(n + ' postagens atualizadas. Salvo automaticamente em instantes.');
  };
  G.copiarResumo = () => { const r = S.respostas[S.mes.token]; G.copiar((r && r.texto) || JSON.stringify((r || {}).respostas || {}, null, 1)); };
  async function apagarMes(m) {
    for (const id of refsImagens(m.dados)) await window.dbRemove(IMG, id);
    if (m.token) { await window.dbRemove(PUB, m.token); await window.dbRemove(RESP, m.token).catch(() => {}); }
    await window.dbRemove(MES, m.id);
  }
  G.apagarMes = async () => {
    if (!confirm('Apagar ' + nomeMes(S.mes.mes) + ' de ' + S.cliente.nome + '? O link do cliente para de funcionar. Não dá para desfazer.')) return;
    await apagarMes(S.mes); S.sujo = false; toast('Mês apagado'); await carregar(); G.cliente(S.cliente.id);
  };
  G.voltar = async () => { if (S.sujo) await G.salvar(true); S.editandoCliente = false; G.abrir(); };
})();
