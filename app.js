/* 伯劳鸟档案馆 · SHRIKE ARCHIVE 前端（零依赖，离线版复用） */
(function () {
  'use strict';
  const D = window.__CATALOG__ || { meta: {}, projects: [] };
  const CFG = window.__SITE_CONFIG__ || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const OFFLINE = !!window.__OFFLINE__;
  const P = D.projects;
  const byId = {}; P.forEach(p => byId[p.id] = p);

  const FTYPES = [
    { key: 'dwg', label: 'CAD 图纸', en: 'AutoCAD DWG', exts: ['dwg', 'dxf'], color: '#2c6a57', desc: '布点图、施工图、立面与节点' },
    { key: 'pdf', label: 'PDF 方案 / 图纸', en: 'PDF', exts: ['pdf'], color: '#d9532e', desc: '汇报方案、施工图册、出图打印件' },
    { key: 'cdr', label: 'CorelDRAW 源文件', en: 'CDR', exts: ['cdr'], color: '#b07a35', desc: '导视方案排版、发光字、图框' },
    { key: 'skp', label: 'SketchUp 模型', en: 'SKP', exts: ['skp'], color: '#4f7f9e', desc: '空间与标识三维模型（Enscape 渲染）' },
    { key: 'max', label: '3ds Max 模型', en: 'MAX', exts: ['max'], color: '#6d6aa8', desc: '私宅空间场景与渲染工程' },
    { key: 'psd', label: 'Photoshop 源文件', en: 'PSD', exts: ['psd', 'psb'], color: '#3f7fbf', desc: '效果图后期、点位图分层文件' },
    { key: 'img', label: '效果图 / 图像', en: 'JPG · PNG', exts: ['jpg', 'jpeg', 'png'], color: '#c8a45c', desc: 'Enscape / 3ds Max 成图与过程图' },
    { key: 'xls', label: '清单 / 表格', en: 'XLSX', exts: ['xlsx', 'xls'], color: '#4b8b5a', desc: '标识清单、主材报价、出图记录' },
    { key: 'doc', label: '文档 / 汇报', en: 'DOCX · PPTX', exts: ['docx', 'doc', 'pptx'], color: '#8b6f5a', desc: '修改意见、考察纪要、汇报文件' },
    { key: 'zip', label: '压缩包 / 其他', en: 'ZIP · RAR', exts: ['zip', 'rar', '7z', 'mp4', 'txt'], color: '#8a8f88', desc: '贴图、素材包与视频' }
  ];
  const FT = {}; FTYPES.forEach(f => FT[f.key] = f);
  const TYPES = [
    { key: 'medical', label: '医疗导视', en: 'Medical Wayfinding', desc: '医院、妇幼、中医院的全域导视与文化空间' },
    { key: 'commercial', label: '文旅商业', en: 'Hospitality & Retail', desc: '酒店、乐园、银行、校园与展陈' },
    { key: 'residential', label: '私宅定制', en: 'Residential', desc: '全屋定制效果图、柜体深化与报价' },
    { key: 'signage', label: '标识导视', en: 'Signage', desc: '通用标识导视项目' },
    { key: 'corporate', label: '品牌标准', en: 'Brand Assets', desc: '公司画册、图框与模板' },
    { key: 'reference', label: '户型资料', en: 'Floorplan Library', desc: '楼盘户型图前置素材' }
  ];
  const TMAP = {}; TYPES.forEach(t => TMAP[t.key] = t);

  // ext totals
  const EXT_TOTAL = {}, EXT_SIZE = {};
  P.forEach(p => Object.entries(p.ext).forEach(([e, n]) => { EXT_TOTAL[e] = (EXT_TOTAL[e] || 0) + n; EXT_SIZE[e] = (EXT_SIZE[e] || 0) + 0; }));
  const SIZE_BY_FT = {}; // projects' total size per ftype (approx by file presence)
  FTYPES.forEach(f => { SIZE_BY_FT[f.key] = 0; });
  function ftCount(key) { return FT[key].exts.reduce((a, e) => a + (EXT_TOTAL[e] || 0), 0); }
  function pHasFT(p, key) { return FT[key].exts.some(e => (p.ext[e] || 0) > 0); }

  const state = { q: '', type: 'all', ftype: 'all', from: '', to: '', sort: 'new', city: 'all' };
  let currentView = 'home';
  let lastView = 'home';

  const fileUrl = p => 'file:///' + encodeURI(String(p || '').replace(/\\/g, '/'));
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pdateKey(p) { return p.date.replace('.', '-'); }
  function srcPath(p) {
    if (p.root === 'I') return 'I:\\2023工作\\' + p.title;
    if (p.root === 'corporate') return 'J:\\2024.7-2025.6华宸工程装备有限公司\\1';
    return 'J:\\2024.7-2025.6华宸工程装备有限公司\\1\\' + p.title;
  }
  function filtered() {
    let list = P.filter(p => {
      if (state.type !== 'all' && p.type !== state.type) return false;
      if (state.ftype !== 'all' && !pHasFT(p, state.ftype)) return false;
      if (state.city !== 'all' && p.city !== state.city) return false;
      const k = pdateKey(p);
      if (state.from && k < state.from.slice(0, 7)) return false;
      if (state.to && k > state.to.slice(0, 7)) return false;
      if (state.q) {
        const hay = (p.title + ' ' + p.city + ' ' + p.typeLabel + ' ' + p.date + ' ' + (p.tags || []).join(' ') + ' ' + p.note).toLowerCase();
        if (!state.q.toLowerCase().split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    });
    if (state.sort === 'new') list.sort((a, b) => b.date.localeCompare(a.date) || b.items.length - a.items.length);
    else if (state.sort === 'old') list.sort((a, b) => a.date.localeCompare(b.date));
    else if (state.sort === 'size') list.sort((a, b) => b.size - a.size);
    else if (state.sort === 'items') list.sort((a, b) => b.items.length - a.items.length);
    return list;
  }

  function coverHTML(p, eager) {
    if (p.cover) return `<img src="${p.cover}" alt="${esc(p.title)}" ${eager ? '' : 'loading="lazy"'} decoding="async">`;
    return `<div class="ph">${esc(p.title.slice(0, 1))}</div>`;
  }
  function card(p) {
    const chips = [['dwg', 'CAD'], ['pdf', 'PDF'], ['cdr', 'CDR'], ['skp', 'SKP'], ['max', 'MAX'], ['psd', 'PS']]
      .filter(([e]) => (p.ext[e] || 0) > 0).slice(0, 3)
      .map(([e, l]) => `<span class="mini">${l} ${p.ext[e]}</span>`).join('');
    return `<article class="card" data-id="${p.id}" tabindex="0" role="link" aria-label="${esc(p.title)}">
      <div class="cover">${coverHTML(p)}<span class="date">${p.date}</span><span class="tlabel">${esc(p.typeLabel)}</span><span class="city">${esc(p.city)}</span></div>
      <div class="card-b"><h3>${esc(p.title)}</h3><p>${esc(p.note)}</p>
        <div class="card-f">${chips}<span class="more">查看 →</span></div></div></article>`;
  }
  function bindCards(root) {
    $$('.card[data-id]', root).forEach(el => {
      const go = () => location.hash = '#/project/' + el.dataset.id;
      el.addEventListener('click', go);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  // ---------------------------------------------------------------- HOME
  function renderHome() {
    const withCover = P.filter(p => p.cover);
    const hasImg = p => p.items.some(it => it.t === 'img');
    const pick = (type) => {
      const pool = withCover.filter(p => p.type === type);
      return pool.filter(hasImg).sort((a, b) => b.items.length - a.items.length)[0] || pool.sort((a, b) => b.items.length - a.items.length)[0];
    };
    const f1 = pick('medical') || withCover[0], f2 = pick('residential') || withCover[1], f3 = pick('commercial') || withCover[2];
    let f4 = pick('medical') || withCover[3];
    if (f4 && f4.id === (f1 && f1.id)) f4 = withCover.find(p => p.id !== (f1 && f1.id) && p.id !== (f2 && f2.id) && p.id !== (f3 && f3.id)) || f4;
    const years = [...new Set(P.map(p => p.year))].sort();
    const meta = D.meta || {};
    const featured = [];
    ['medical', 'residential', 'commercial', 'corporate'].forEach(t => {
      withCover.filter(p => p.type === t).sort((a, b) => b.items.length - a.items.length).slice(0, 2).forEach(p => { if (!featured.find(x => x.id === p.id)) featured.push(p); });
    });
    const featured6 = featured.slice(0, 6);
    const latest = P.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
    const typeCount = t => P.filter(p => p.type === t).length;

    $('#view').innerHTML = `
    <section class="hero">
      <div class="hero-grid">
        <div class="hero-copy">
          <span class="kicker">SHRIKE ARCHIVE · SESSION 01${OFFLINE ? ' · OFFLINE' : ''}</span>
          <h1>伯劳鸟<em>档案馆</em></h1>
          <p class="lead">收录 2023 年上高的私宅定制效果图，与华宸 2024–2025 的医院导视、文旅标识和品牌画册。按「时间 + 项目」整理每一件作品：既能看清方案，也能顺着线索找到源文件。</p>
          <div class="hero-cta">
            <a class="btn light" href="#/gallery">浏览全部作品 <span>→</span></a>
            <a class="btn orange" href="#/map">打开项目地图</a>
          </div>
          <div class="hero-meta">
            <div><b>${meta.projects || P.length}</b><span>个项目</span></div>
            <div><b>${fmtNum(meta.files || 0)}</b><span>个文件</span></div>
            <div><b>${meta.sizeLabel || ''}</b><span>总素材体量</span></div>
            <div><b>${meta.items || 0}</b><span>张可视化预览</span></div>
            <div><b>${years[0]}–${years[years.length - 1]}</b><span>时间跨度</span></div>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="ha-note">VISUAL INDEX // 2023—2025</span>
          ${[f1, f2, f3, f4].filter(Boolean).map((p, i) => `<a class="ha${i + 1}" href="#/project/${p.id}" tabindex="-1">${p.cover ? `<img src="${p.cover}" alt="">` : ''}</a>`).join('')}
          <span class="tag">${esc(f1 ? f1.date : '')} · ${esc(f1 ? f1.title : '')}</span>
        </div>
      </div>
    </section>

    <div class="stat4">
      <div class="st"><i>01 / PROJECTS</i><b>${P.filter(p => p.type === 'medical').length}</b><span>医疗导视项目 · 医院 / 妇幼 / 中医院</span></div>
      <div class="st"><i>02 / RESIDENTIAL</i><b>${P.filter(p => p.type === 'residential').length}</b><span>私宅定制项目 · 效果图与柜体深化</span></div>
      <div class="st"><i>03 / DRAWINGS</i><b>${fmtNum((EXT_TOTAL.dwg || 0))}</b><span>DWG 图纸 · 布点 / 施工 / 立面</span></div>
      <div class="st"><i>04 / RENDERS</i><b>${fmtNum((EXT_TOTAL.jpg || 0) + (EXT_TOTAL.png || 0))}</b><span>渲染与图像文件 · 3ds Max / Enscape</span></div>
    </div>

    <section class="sec">
      <div class="sec-head"><div><small>Disciplines</small><h2>四条创作线索</h2></div><a class="more" href="#/types">按文件类型查看 →</a></div>
      <div class="tiles">
        <a class="tile t-medical" href="#/gallery?type=medical"><span class="no">A · 医疗文化</span><h3>医疗导视</h3><p>${esc(TMAP.medical.desc)}</p><span class="cnt"><b>${typeCount('medical')}</b> 个项目</span><span class="big">医</span></a>
        <a class="tile t-commercial" href="#/gallery?type=commercial"><span class="no">B · 空间标识</span><h3>文旅商业</h3><p>${esc(TMAP.commercial.desc)}</p><span class="cnt"><b>${typeCount('commercial')}</b> 个项目</span><span class="big">标</span></a>
        <a class="tile t-residential" href="#/gallery?type=residential"><span class="no">C · 私宅定制</span><h3>私宅定制</h3><p>${esc(TMAP.residential.desc)}</p><span class="cnt"><b>${typeCount('residential')}</b> 个项目</span><span class="big">宅</span></a>
        <a class="tile t-corporate" href="#/gallery?type=corporate"><span class="no">D · 品牌资产</span><h3>品牌标准</h3><p>${esc(TMAP.corporate.desc)}</p><span class="cnt"><b>${typeCount('corporate')}</b> 个项目</span><span class="big">品</span></a>
      </div>
    </section>

    <section class="sec">
      <div class="sec-head"><div><small>Selected Works</small><h2>精选项目</h2></div><a class="more" href="#/gallery">全部 ${P.length} 个项目 →</a></div>
      <div class="grid">${featured6.map(card).join('')}</div>
    </section>

    <section class="sec">
      <div class="sec-head"><div><small>How I Work</small><h2>从现场到落地的工作流</h2></div><a class="more" href="#/about">关于这套方法 →</a></div>
      <div class="type-note">
        <div class="tn"><b>① 读图与布点</b>拿到建筑平面 / 装修施工图，清理底图、标动线，按楼层与科室落点位（DWG）。</div>
        <div class="tn"><b>② 方案与效果</b>CorelDRAW 排方案册，SketchUp + Enscape 出空间效果图，Photoshop 做后期与点位分区。</div>
        <div class="tn"><b>③ 施工与清单</b>施工图深化、发光字大样、材料工艺标注；Excel 清单对齐数量、规格、材质与报价。</div>
      </div>
    </section>

    <section class="sec">
      <div class="sec-head"><div><small>Recently</small><h2>最近的项目</h2></div><a class="more" href="#/timeline">完整时间线 →</a></div>
      <div class="tl-list">
        ${latest.map(p => `<a class="tl-item" href="#/project/${p.id}"><img src="${p.cover || 'assets/mark.svg'}" alt="" loading="lazy"><div><b>${esc(p.title)}</b><small>${esc(p.typeLabel)} · ${esc(p.city)} · ${p.files} 个文件</small></div><span class="meta">${p.date}</span></a>`).join('')}
      </div>
    </section>`;
    bindCards($('#view'));
  }

  // ---------------------------------------------------------------- GALLERY
  function renderGallery() {
    const counts = { all: P.length };
    P.forEach(p => counts[p.type] = (counts[p.type] || 0) + 1);
    const typeKeys = ['medical', 'commercial', 'residential', 'signage', 'corporate', 'reference'].filter(k => counts[k]);
    const ftCounts = {}; FTYPES.forEach(f => ftCounts[f.key] = P.filter(p => pHasFT(p, f.key)).length);
    const years = [...new Set(P.map(p => p.year))].sort();

    $('#view').innerHTML = `
      <div class="page-head">
        <div><span class="kicker">Gallery · 作品库</span><h1>按时间与项目，找到你做过的每一件作品。</h1>
        <p class="sub">支持按项目类型、文件类型、制作日期区间与关键词组合筛选；点击任意项目卡片进入详情，查看方案页、效果图与源文件清单。</p></div>
        <span class="count" id="gCount"></span>
      </div>
      <div class="filters">
        <div class="f-row">
          <label class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
            <input id="gSearch" type="search" placeholder="搜索项目名称、城市、关键词…" value="${esc(state.q)}" autocomplete="off"><kbd>/</kbd></label>
          <select class="sel" id="gSort" aria-label="排序">
            <option value="new"${state.sort === 'new' ? ' selected' : ''}>最新优先</option>
            <option value="old"${state.sort === 'old' ? ' selected' : ''}>最早优先</option>
            <option value="size"${state.sort === 'size' ? ' selected' : ''}>体量最大</option>
            <option value="items"${state.sort === 'items' ? ' selected' : ''}>素材最多</option>
          </select>
        </div>
        <div class="f-row"><span class="lab" style="font-family:var(--mono);font-size:9.5px;color:var(--muted);letter-spacing:.1em">项目</span>
          <div class="chips" id="gTypes">
            <button class="fbtn${state.type === 'all' ? ' on' : ''}" data-type="all">全部<small>${counts.all}</small></button>
            ${typeKeys.map(k => `<button class="fbtn${state.type === k ? ' on' : ''}" data-type="${k}">${TMAP[k].label}<small>${counts[k]}</small></button>`).join('')}
          </div>
        </div>
        <div class="f-row"><span class="lab" style="font-family:var(--mono);font-size:9.5px;color:var(--muted);letter-spacing:.1em">文件</span>
          <div class="chips" id="gFTypes">
            <button class="fbtn${state.ftype === 'all' ? ' on' : ''}" data-ftype="all">全部类型<small>${P.length}</small></button>
            ${FTYPES.filter(f => ftCounts[f.key]).map(f => `<button class="fbtn${state.ftype === f.key ? ' on' : ''}" data-ftype="${f.key}">${f.label}<small>${ftCounts[f.key]}</small></button>`).join('')}
          </div>
        </div>
        <div class="f-row">
          <span class="lab" style="font-family:var(--mono);font-size:9.5px;color:var(--muted);letter-spacing:.1em">日期</span>
          <div class="chips" id="gYears">
            <button class="fbtn${!state.from && !state.to ? ' on' : ''}" data-year="all">全部年份</button>
            ${years.map(y => `<button class="fbtn${state.from === y + '-01' && state.to === y + '-12' ? ' on' : ''}" data-year="${y}">${y}</button>`).join('')}
          </div>
          <div class="datebox"><input type="date" id="gFrom" value="${state.from}" aria-label="开始日期"><span>至</span><input type="date" id="gTo" value="${state.to}" aria-label="结束日期"></div>
        </div>
      </div>
      <div class="active-tags" id="gTags"></div>
      <div class="grid" id="gGrid"></div>
      <div class="empty" id="gEmpty" hidden><b>没有匹配的项目</b>试试放宽日期范围，或清除部分筛选条件。</div>`;

    const paint = () => {
      const list = filtered();
      $('#gCount').textContent = `显示 ${list.length} / ${P.length} 个项目`;
      $('#gGrid').innerHTML = list.map(card).join('');
      $('#gEmpty').hidden = list.length > 0;
      $('#gGrid').style.display = list.length ? '' : 'none';
      bindCards($('#gGrid'));
      $('#gTypes').querySelectorAll('.fbtn').forEach(b => b.classList.toggle('on', b.dataset.type === state.type));
      $('#gFTypes').querySelectorAll('.fbtn').forEach(b => b.classList.toggle('on', b.dataset.ftype === state.ftype));
      $('#gYears').querySelectorAll('.fbtn').forEach(b => b.classList.toggle('on', b.dataset.year === 'all' ? (!state.from && !state.to) : (state.from === b.dataset.year + '-01' && state.to === b.dataset.year + '-12')));
      // tags
      const tags = [];
      if (state.q) tags.push(['q', '关键词：' + state.q]);
      if (state.type !== 'all') tags.push(['type', '类型：' + TMAP[state.type].label]);
      if (state.ftype !== 'all') tags.push(['ftype', '文件：' + FT[state.ftype].label]);
      if (state.city !== 'all') tags.push(['city', '城市：' + state.city]);
      if (state.from || state.to) tags.push(['date', '日期：' + (state.from || '最早') + ' → ' + (state.to || '至今')]);
      $('#gTags').innerHTML = tags.length ? tags.map(([k, t]) => `<span class="at">${esc(t)}<button data-rm="${k}" aria-label="移除">×</button></span>`).join('') + `<button class="clear" id="gClear">清除全部</button>` : '';
      syncHash();
    };
    bindGalleryEvents(paint);
    paint();
  }

  function syncHash() {
    if (currentView !== 'gallery') return;
    const q = new URLSearchParams();
    if (state.q) q.set('q', state.q);
    if (state.type !== 'all') q.set('type', state.type);
    if (state.ftype !== 'all') q.set('ftype', state.ftype);
    if (state.from) q.set('from', state.from);
    if (state.to) q.set('to', state.to);
    if (state.city !== 'all') q.set('city', state.city);
    if (state.sort !== 'new') q.set('sort', state.sort);
    const s = q.toString();
    history.replaceState(null, '', '#/gallery' + (s ? '?' + s : ''));
  }

  function bindGalleryEvents(paint) {
    const search = $('#gSearch');
    let timer;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { state.q = search.value.trim(); paint(); }, 160); });
    $('#gSort').addEventListener('change', e => { state.sort = e.target.value; paint(); });
    $('#gTypes').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (!b) return; state.type = b.dataset.type; paint(); });
    $('#gFTypes').addEventListener('click', e => { const b = e.target.closest('[data-ftype]'); if (!b) return; state.ftype = b.dataset.ftype; paint(); });
    $('#gYears').addEventListener('click', e => {
      const b = e.target.closest('[data-year]'); if (!b) return;
      if (b.dataset.year === 'all') { state.from = ''; state.to = ''; } else { state.from = b.dataset.year + '-01'; state.to = b.dataset.year + '-12'; }
      $('#gFrom').value = state.from; $('#gTo').value = state.to; paint();
    });
    $('#gFrom').addEventListener('change', e => { state.from = e.target.value; paint(); });
    $('#gTo').addEventListener('change', e => { state.to = e.target.value; paint(); });
    $('#gTags').addEventListener('click', e => {
      const rm = e.target.closest('[data-rm]');
      if (rm) {
        const k = rm.dataset.rm;
        if (k === 'q') { state.q = ''; $('#gSearch').value = ''; }
        if (k === 'type') state.type = 'all';
        if (k === 'ftype') state.ftype = 'all';
        if (k === 'city') state.city = 'all';
        if (k === 'date') { state.from = ''; state.to = ''; $('#gFrom').value = ''; $('#gTo').value = ''; }
        paint();
      } else if (e.target.id === 'gClear') {
        Object.assign(state, { q: '', type: 'all', ftype: 'all', from: '', to: '', city: 'all', sort: 'new' });
        renderGallery();
      }
    });
  }

  // ---------------------------------------------------------------- TYPES
  function renderTypes() {
    const rows = FTYPES.map(f => ({ f, n: ftCount(f.key) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
    const max = Math.max(...rows.map(r => r.n));
    const total = rows.reduce((a, r) => a + r.n, 0);
    $('#view').innerHTML = `
      <div class="page-head"><div><span class="kicker">Index by File Type</span><h1>按文件类型，看懂一套图是怎么组成的。</h1>
      <p class="sub">同一个项目里，DWG 负责落点与施工，CDR 负责方案表达，SKP / MAX 负责空间与效果图，XLSX 负责数量与报价——点击任意一行，回到作品库查看该类文件所在的项目。</p></div>
      <span class="count">${ftCount('dwg')} DWG · ${ftCount('pdf')} PDF · ${ftCount('cdr')} CDR</span></div>
      <div class="type-index">
        ${rows.map((r, i) => `<div class="tr" data-ftype="${r.f.key}" tabindex="0" role="button">
          <span class="idx">${String(i + 1).padStart(2, '0')}</span>
          <span class="nm"><i class="dot" style="background:${r.f.color}"></i><span><b>${r.f.label}</b><small>${r.f.en} · ${r.f.desc}</small></span></span>
          <span class="bar"><i style="width:${Math.max(4, r.n / max * 100)}%;background:${r.f.color}"></i></span>
          <span class="num">${fmtNum(r.n)} 个</span>
          <span class="sz">${P.filter(p => pHasFT(p, r.f.key)).length} 个项目</span>
          <span class="arrow">→</span></div>`).join('')}
      </div>
      <div class="type-note">
        <div class="tn"><b>图纸链路</b>DWG 布点 / 施工图是核心交付物，常与同名 PDF 成套出现；PDF 多为打印出图或方案汇报稿。</div>
        <div class="tn"><b>表达链路</b>CDR 方案册 → SKP / Enscape 效果图 → PSD 后期。本项目里 CDR 内嵌了逐页预览，可以直接在网页里翻方案册。</div>
        <div class="tn"><b>交付链路</b>XLSX 清单（名称 / 规格 / 数量 / 材质工艺）+ DOCX 修改意见 + PPTX 汇报，是项目复盘的文本线索。</div>
      </div>`;
    const go = key => { state.ftype = key; state.type = 'all'; state.city = 'all'; location.hash = '#/gallery?ftype=' + key; };
    $$('.tr', $('#view')).forEach(el => {
      el.addEventListener('click', () => go(el.dataset.ftype));
      el.addEventListener('keydown', e => { if (e.key === 'Enter') go(el.dataset.ftype); });
    });
  }

  // ---------------------------------------------------------------- TIMELINE
  function renderTimeline() {
    const byYear = {};
    P.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach(p => {
      (byYear[p.year] = byYear[p.year] || {});
      (byYear[p.year][p.date] = byYear[p.year][p.date] || []).push(p);
    });
    const years = Object.keys(byYear).sort().reverse();
    $('#view').innerHTML = `
      <div class="page-head"><div><span class="kicker">Timeline · 时间线</span><h1>${years[years.length - 1]} — ${years[0]}，按时间回看。</h1>
      <p class="sub">日期优先取自文件名与文档中的年月（如 2024.12、20250216）；没有文字日期时取文件修改时间的中位值。可能有一两个月的误差，但顺序基本可靠。</p></div>
      <span class="count">${P.length} 个项目</span></div>
      ${years.map(y => `<div class="tl-year"><b>${y}</b><span>YEAR</span><em>${Object.values(byYear[y]).flat().length} 个项目</em></div>
        ${Object.keys(byYear[y]).sort().reverse().map(m => `<div class="tl-month"><span class="m">${m.replace('.', ' / ')}</span><div class="tl-list">
          ${byYear[y][m].map(p => `<a class="tl-item" href="#/project/${p.id}"><img src="${p.cover || 'assets/mark.svg'}" alt="" loading="lazy"><div><b>${esc(p.title)}</b><small>${esc(p.typeLabel)} · ${esc(p.city)} · ${esc(p.sizeLabel)}</small></div><span class="meta">${p.files} 文件 · ${p.items} 预览</span></a>`).join('')}
        </div></div>`).join('')}`).join('')}`;
  }

  // ---------------------------------------------------------------- MAP
  function cityGroups() {
    const m = new Map();
    P.forEach(p => {
      const k = p.city;
      if (!m.has(k)) m.set(k, { city: k, province: p.province, lat: p.lat, lng: p.lng, projects: [] });
      m.get(k).projects.push(p);
    });
    return Array.from(m.values()).sort((a, b) => b.projects.length - a.projects.length);
  }
  function renderMap() {
    const groups = cityGroups();
    $('#view').innerHTML = `
      <div class="page-head"><div><span class="kicker">Atlas · 项目地图</span><h1>项目都做在哪里？</h1>
      <p class="sub">Leaflet 开源地图 + 高德街道/卫星瓦片，按项目名称里的地名自动落位。点击标牌可查看该城市的项目；未写明地点的商业项目暂按公司所在地南昌标注。</p></div>
      <span class="count">${groups.length} 个城市 · ${P.length} 个项目</span></div>
      <div class="atlas">
        <div class="map-card">
          <div id="mapBox"></div>
          <div class="map-tools"><button data-base="street" class="on">街道</button><button data-base="sat">卫星</button></div>
          <div class="map-note" id="mapNote">高德地图 · 点击标牌查看该城市的项目</div>
          <div class="map-fallback" id="mapFallback" hidden></div>
        </div>
        <div class="atlas-side">
          ${groups.map((g, i) => `<div class="city-row" data-city="${esc(g.city)}" tabindex="0" role="button"><span class="rank">${String(i + 1).padStart(2, '0')}</span><div><b>${esc(g.city)}</b><small>${esc(g.province)} · ${g.projects.length} 个项目</small></div><span class="n">${g.projects.length}</span></div>`).join('')}
          <p class="atlas-foot">地图库：Leaflet 1.9（开源 BSD）；底图：高德地图街道 / 卫星瓦片（GCJ-02）。点击城市条目可进入作品库按城市筛选。</p>
        </div>
      </div>`;
    const goCity = city => { state.city = city; state.type = 'all'; state.ftype = 'all'; state.from = ''; state.to = ''; location.hash = '#/gallery?city=' + encodeURIComponent(city); };
    $$('.city-row', $('#view')).forEach(el => {
      el.addEventListener('click', () => goCity(el.dataset.city));
      el.addEventListener('keydown', e => { if (e.key === 'Enter') goCity(el.dataset.city); });
    });
    initLeafletMap(groups);
  }
  function mapFallbackShow(groups) {
    const fb = $('#mapFallback'); if (!fb) return;
    const mb = $('#mapBox'); if (mb) mb.style.display = 'none';
    fb.hidden = false;
    drawScatter(groups, groups[0].projects.length);
  }
  function drawScatter(groups, maxN) {
    const box = $('#mapFallback'); if (!box) return;
    const prov = new Map();
    groups.forEach(g => { if (!prov.has(g.province)) prov.set(g.province, { name: g.province, n: 0, cities: [] }); const pv = prov.get(g.province); pv.n += g.projects.length; pv.cities.push(g); });
    const list = Array.from(prov.values()).sort((a, b) => b.n - a.n);
    box.innerHTML = `<div class="pf-head"><b>按省份分布</b><span>地图库未加载时的备用索引</span></div><div class="prov-grid">` +
      list.map(pv => `<div class="prov"><div class="prov-h"><b>${esc(pv.name)}</b><span>${pv.n} 个项目</span></div>${pv.cities.map(g => `<button class="city-pill" data-city="${esc(g.city)}"><span>${esc(g.city)}</span><i style="width:${Math.max(8, g.projects.length / maxN * 100)}%"></i><b>${g.projects.length}</b></button>`).join('')}</div>`).join('') + `</div>`;
    $$('.city-pill', box).forEach(el => {
      el.addEventListener('click', () => {
        const g = groups.find(x => x.city === el.dataset.city);
        if (g.projects.length === 1) location.hash = '#/project/' + g.projects[0].id;
        else { state.city = g.city; state.type = 'all'; state.ftype = 'all'; state.from = ''; state.to = ''; location.hash = '#/gallery?city=' + encodeURIComponent(g.city); }
      });
    });
  }
  function initLeafletMap(groups) {
    if (!window.L) { mapFallbackShow(groups); return; }
    try {
      const map = L.map('mapBox', { minZoom: 4, maxZoom: 18, zoomControl: true, scrollWheelZoom: false });
      const attr = '<span style="color:#4a5f7e">© 高德地图</span>';
      const street = L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', { subdomains: '1234', maxZoom: 18, attribution: attr });
      const sat = L.tileLayer('https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}', { subdomains: '1234', maxZoom: 18, attribution: attr });
      street.addTo(map);
      const OFF = [[0, 0], [-46, -20], [46, -20], [-46, 20], [46, 20], [0, -40], [0, 40], [-92, 0], [92, 0], [-92, -30], [92, -30], [0, 60]];
      const cell = {}, filled = {};
      groups.forEach(g => {
        const short = g.city.replace(/(市|县|区)$/, '').replace('宜春市', '');
        const ck = Math.round(g.lat * 1.5) + '_' + Math.round(g.lng * 1.5);
        cell[ck] = (cell[ck] || 0) + 1;
        const idx = cell[ck] - 1; filled[ck] = idx;
        const o = OFF[idx % OFF.length];
        const icon = L.divIcon({ className: 'shrike-pin', html: `<b>${esc(short)}·${g.projects.length}</b>`, iconSize: [56, 24], iconAnchor: [28 + o[0], 24 + o[1]], popupAnchor: [-o[0], -24 - o[1]] });
        const m = L.marker([g.lat, g.lng], { icon, title: g.city }).addTo(map);
        const list = g.projects.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12).map(p => `<a href="#/project/${p.id}">${p.date} · ${esc(p.title)}</a>`).join('');
        m.bindPopup(`<b>${esc(g.city)} · ${g.projects.length} 个项目</b>${list}`);
      });
      const pts = groups.map(g => [g.lat, g.lng]);
      map.fitBounds(pts, { padding: [46, 46], maxZoom: 7 });
      $$('.map-tools button', $('#view')).forEach(b => b.addEventListener('click', () => {
        $$('.map-tools button', $('#view')).forEach(x => x.classList.toggle('on', x === b));
        if (b.dataset.base === 'sat') { map.removeLayer(street); sat.addTo(map); $('#mapNote').textContent = '高德卫星影像 · 点击标牌查看项目'; }
        else { map.removeLayer(sat); street.addTo(map); $('#mapNote').textContent = '高德地图 · 点击标牌查看该城市的项目'; }
      }));
      setTimeout(() => map.invalidateSize(), 260);
    } catch (e) { mapFallbackShow(groups); }
  }

  // ---------------------------------------------------------------- ABOUT
  function renderAbout() {
    const years = {}; P.forEach(p => years[p.year] = (years[p.year] || 0) + 1);
    const yk = Object.keys(years).sort().reverse();
    const ymax = Math.max(...Object.values(years));
    const exts = Object.entries(EXT_TOTAL).sort((a, b) => b[1] - a[1]).slice(0, 14);
    const meta = D.meta || {};
    const webpdfN = P.reduce((a, p) => a + ((p.webpdfs || []).length), 0);
    $('#view').innerHTML = `
      <div class="page-head"><div><span class="kicker">About the Archive</span><h1>伯劳鸟档案馆，是什么？</h1>
      <p class="sub">2023—2025 个人作品档案：101 个项目、6,660 个文件、85 GB 工作现场，被整理成可浏览、可检索、可回到源文件的索引。</p></div></div>
      <div class="prose">
        <div class="txt">
          <div class="pull">「做过的东西不该只躺在硬盘里。它应该能被看见、被检索，也能随时回到源文件继续深化。」</div>
          <p><b>名字</b>：伯劳鸟（Shrike）是一种会把收获挂起来慢慢享用的鸟；档案馆取它的「收藏、索引、随时可取」之意。英文名 <b>SHRIKE ARCHIVE</b>。</p>
          <p><b>访问密码</b>：目录数据使用 PBKDF2 + AES-GCM 加密，只有输入正确密码才会在浏览器本地解密并显示；密码可勾选在本设备记住 30 天。图片与在线预览仍在公开仓库中，如需完全私密请改用离线版或私有部署。</p>
          <h3>怎么看清晰大图 / 完整文件</h3>
          <p>① 缩略图点击后打开<strong>超清预览</strong>（1600px 大图）；② 有方案册的项目在详情页提供 <strong>「在线翻阅完整方案」</strong>（已压缩为网页 PDF，可放大、翻页）；③ 需要编辑源文件时，用<strong>离线版</strong>点击文件即可调用本机 AutoCAD / SketchUp / Office 打开，或复制原始路径到资源管理器。</p>
          <h3>分类逻辑</h3>
          <p>两条线索：<b>按项目</b>（时间 + 项目名、所在地、类型）与<b>按文件类型</b>（DWG 图纸、PDF 方案册、CDR 源文件、SKP 模型、3ds Max、PSD、图像、清单、文档）。可叠加筛选、日期区间与关键词。</p>
          <h3>地图</h3>
          <p>项目地图使用开源 <b>Leaflet</b> 渲染，底图采用<strong>高德地图</strong>街道瓦片与卫星影像（GCJ-02 坐标），无需 API Key；按城市聚合并可点开查看项目。</p>
          <h3>下一步</h3>
          <div class="roadmap">
            <div class="rm"><i>STEP 02</i><b>CAD 预览与出图</b><p>用 LibreDWG → DXF → 渲染，为更多 DWG 生成图纸预览；用 cadkit / FreeCAD 做参数化标牌。</p></div>
            <div class="rm"><i>STEP 03</i><b>建模与渲染</b><p>SketchUp Ruby / Blender 脚本生成标识与空间模型；Blender 批量出图，形成可复用模板。</p></div>
            <div class="rm"><i>STEP 04</i><b>持续归档</b><p>每次新项目自动入库；离线版可一键打开源文件；后续可迁移到独立域名。</p></div>
          </div>
        </div>
        <div>
          <div class="about-card"><h4>档案概览</h4>
            <dl><dt>项目</dt><dd>${meta.projects || P.length} 个（含资料/品牌资产）</dd>
            <dt>文件</dt><dd>${fmtNum(meta.files || 0)} 个 · ${meta.sizeLabel || ''}</dd>
            <dt>预览</dt><dd>${meta.items || 0} 张（缩略图 + 超清大图）</dd>
            <dt>在线方案</dt><dd>${webpdfN} 本网页 PDF</dd>
            <dt>数据来源</dt><dd>J://2024.7-2025.6华宸…//1<br>I://2023工作</dd>
            <dt>本站</dt><dd>liley2333.github.io<br><span style="color:var(--muted)">（yichinose.github.io 待授权后迁移）</span></dd>
            <dt>源码</dt><dd>私有仓库 work-archive-source</dd></dl>
          </div>
          <div class="about-card"><h4>项目年份分布</h4>
            <div class="yearbars">${yk.map(y => `<div class="yb"><span>${y}</span><div class="bar"><i style="width:${years[y] / ymax * 100}%"></i></div><b>${years[y]} 个</b></div>`).join('')}</div>
          </div>
          <div class="about-card"><h4>文件类型 Top ${exts.length}</h4>
            <div class="extlist">${exts.map(([e, n]) => `<span class="e">.${e} <b>${fmtNum(n)}</b></span>`).join('')}</div>
          </div>
          <div class="about-card"><h4>说明</h4>
            <p style="font-size:12px;color:var(--ink-2);line-height:1.8">原始工程文件（85 GB）保存在本机硬盘；GitHub 只放源码、目录数据、压缩预览与网页 PDF。日期为文件名/文件时间推算，地点按项目名推断。地图数据 © 高德地图。</p></div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- DETAIL
  const DET = { cur: 'all', p: null, items: [], kfExpanded: false };
  function renderDetail(p) {
    DET.p = p; DET.cur = 'all'; DET.kfExpanded = false;
    const rootPath = srcPath(p);
    const itemCounts = {}; p.items.forEach(it => itemCounts[it.t] = (itemCounts[it.t] || 0) + 1);
    const tabs = [['all', '全部'], ['img', '效果图'], ['cdr', '方案页'], ['pdf', 'PDF'], ['psd', 'PS 源文件'], ['skp', '模型']].filter(([k]) => k === 'all' || itemCounts[k]);
    const extChips = Object.entries(p.ext).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([e, n]) => `<span>.${esc(e)} ${n}</span>`).join('');
    const webpdfs = p.webpdfs || [];
    $('#detail').innerHTML = `
      <button class="d-back" id="dBack">← 返回</button>
      <div class="d-head">
        ${p.cover ? `<img class="bg" src="${p.cover}" alt="">` : ''}
        <div class="d-top">
          <span class="kicker">${esc(p.typeLabel)} · ${esc(p.city)} · ${p.date}</span>
          <h1>${esc(p.title)}</h1>
          <div class="d-meta"><span class="chip">${p.root === 'J' ? '华宸 · 2024–2025' : p.root === 'I' ? '上高 · 2023' : '品牌资产'}</span><span class="chip">${p.files} 个文件</span><span class="chip">${p.sizeLabel}</span><span class="chip">${p.items.length} 张预览</span>${(p.tags || []).map(t => `<span class="chip">#${esc(t)}</span>`).join('')}</div>
        </div>
      </div>
      <div class="d-body">
        <div class="d-grid">
          <div>
            <p class="d-note">${esc(p.note)}</p>
            <div class="d-stats">
              <div><b>${p.ext.dwg || 0}</b><span>DWG 图纸</span></div>
              <div><b>${p.ext.pdf || 0}</b><span>PDF 文档</span></div>
              <div><b>${(p.ext.skp || 0) + (p.ext.max || 0)}</b><span>三维模型</span></div>
              <div><b>${(p.ext.jpg || 0) + (p.ext.png || 0)}</b><span>图像 / 效果图</span></div>
            </div>
            ${webpdfs.length ? `<h3 class="d-sec-title">在线翻阅完整方案 <small>WEB PDF</small></h3><div class="webpdfs">${webpdfs.map(w => `<a class="webpdf" href="${w.url}" target="_blank" rel="noopener"><span class="ico">PDF</span><div><b>${esc(w.title)}</b><small>已压缩为网页版 · ${w.pages}${w.total > w.pages ? ' / ' + w.total : ''} 页 · ${(w.size / 1048576).toFixed(1)} MB · 可放大翻页</small></div><span class="go">打开全文 ↗</span></a>`).join('')}</div>` : ''}
            <h3 class="d-sec-title">方案与效果预览 <small>${p.items.length} PREVIEWS · 点图看超清</small></h3>
            <div class="gal-tabs" id="dTabs">${tabs.map(([k, l]) => `<button class="fbtn${k === 'all' ? ' on' : ''}" data-it="${k}">${l}${k === 'all' ? '' : ' <small>' + itemCounts[k] + '</small>'}</button>`).join('')}</div>
            <div class="gal" id="dGal"></div>
            <h3 class="d-sec-title">关键文件清单 <small>KEY FILES</small></h3>
            <div class="kf"><div class="kfh"><span>文件名 / 所在目录</span><span>类型</span><span style="text-align:right">大小</span><span style="text-align:right">${OFFLINE ? '打开' : '路径'}</span></div><div id="kfRows"></div><button class="kf-toggle" id="kfMore"></button></div>
          </div>
          <aside class="side-card">
            <h4>项目档案</h4>
            <div class="kv"><span>日期</span><b>${p.date}</b></div>
            <div class="kv"><span>活动区间</span><b>${p.date0} — ${p.date1}</b></div>
            <div class="kv"><span>类型</span><b>${esc(p.typeLabel)}</b></div>
            <div class="kv"><span>所在地</span><b>${esc(p.province)} · ${esc(p.city)}${p.locInferred ? '（推断）' : ''}</b></div>
            <div class="kv"><span>文件 / 体量</span><b>${p.files} / ${p.sizeLabel}</b></div>
            <div class="kv"><span>坐标</span><b>${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}</b></div>
            <div class="path">${esc(rootPath)}</div>
            <div class="d-actions">
              <button class="d-act primary" id="dCopyPath" data-path="${esc(rootPath)}">复制原始路径</button>
              ${OFFLINE ? `<a class="d-act" href="${fileUrl(p.path)}">打开项目文件夹</a>` : ''}
            </div>
            <p style="font-size:10.5px;color:var(--muted);line-height:1.7;margin-top:8px">${OFFLINE ? '离线版：文件清单每行可直接点击「打开」，调用本机软件。' : '在线版只读预览；要编辑 DWG / CDR / SKP 请打开离线版，或复制路径到本机。'}</p>
            <div class="extchips">${extChips}</div>
          </aside>
        </div>
      </div>`;
    const paintGal = () => {
      DET.items = DET.cur === 'all' ? p.items : p.items.filter(i => i.t === DET.cur);
      $('#dGal').innerHTML = DET.items.map((it, idx) => `<figure class="gitem" data-i="${idx}" tabindex="0">
        <span class="badge">${it.t === 'cdr' ? 'CDR' : esc(it.ext || it.t)}</span>
        <div class="im"><img src="${it.thumb}" alt="${esc(it.title)}" loading="lazy" onerror="this.style.display='none'"></div>
        <div class="cap"><b title="${esc(it.title)}">${esc(it.title)}</b><small>${esc(it.sub || '')}${it.pages ? ' · ' + it.pages + ' 页' : ''}</small></div></figure>`).join('');
      $$('#dGal .gitem').forEach(el => {
        const open = () => openLightbox(DET.items, +el.dataset.i);
        el.addEventListener('click', open);
        el.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
      });
      $$('#dTabs .fbtn').forEach(b => b.classList.toggle('on', b.dataset.it === DET.cur));
    };
    const paintKF = () => {
      const list = DET.kfExpanded ? p.keyfiles : p.keyfiles.slice(0, 10);
      $('#kfRows').innerHTML = list.map(f => `<div class="row"><div><b title="${esc(f.n)}">${esc(f.n)}</b><small title="${esc(f.d)}">${esc(f.d)}</small></div><span class="e">${esc(f.e)}</span><span class="s">${esc(f.s)}</span>${f.p ? (OFFLINE ? `<a class="open" href="${fileUrl(f.p)}" title="用本机软件打开">打开 ↗</a>` : `<span class="open" data-copy="${esc(f.p)}" title="${esc(f.p)}">复制</span>`) : '<span class="open"></span>'}</div>`).join('');
      $('#kfMore').textContent = p.keyfiles.length > 10 ? (DET.kfExpanded ? '收起 ↑' : `展开全部 ${p.keyfiles.length} 个关键文件 ↓`) : '';
    };
    $('#dTabs').addEventListener('click', e => { const b = e.target.closest('[data-it]'); if (!b) return; DET.cur = b.dataset.it; paintGal(); });
    $('#kfMore').addEventListener('click', () => { DET.kfExpanded = !DET.kfExpanded; paintKF(); });
    $('#dBack').addEventListener('click', closeDetail);
    const copyText = async (t, el) => {
      try { await navigator.clipboard.writeText(t); el.textContent = '已复制 ✓'; setTimeout(() => { if (el.isConnected) el.textContent = el.classList.contains('d-act') ? '复制原始路径' : '复制'; }, 1400); }
      catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (x) {} ta.remove(); el.textContent = '已复制 ✓'; }
    };
    const cp = $('#dCopyPath'); if (cp) cp.addEventListener('click', () => copyText(cp.dataset.path, cp));
    $('#kfRows').addEventListener('click', e => { const el = e.target.closest('[data-copy]'); if (el) copyText(el.dataset.copy, el); });
    paintGal(); paintKF();
    const d = $('#detail'); d.hidden = false; d.scrollTop = 0;
    document.body.classList.add('lock');
  }
  function closeDetail() {
    $('#detail').hidden = true; document.body.classList.remove('lock');
    if (location.hash.startsWith('#/project/')) {
      history.replaceState(null, '', '#/' + (lastView || 'gallery'));
      route();
    }
  }

  // ---------------------------------------------------------------- LIGHTBOX
  const LB = { list: [], idx: 0 };
  function openLightbox(list, idx) { LB.list = list; LB.idx = idx; $('#lightbox').hidden = false; document.body.classList.add('lock'); paintLB(); }
  function paintLB() {
    const it = LB.list[LB.idx]; if (!it) return;
    $('#lbImg').src = it.large || it.thumb; $('#lbTitle').textContent = it.title; $('#lbSub').textContent = (it.sub || '') + (it.size ? ' · ' + Math.round(it.size / 1024) + ' KB' : '') + (it.large ? ' · 超清预览' : '');
    $('#lbCount').textContent = `${LB.idx + 1} / ${LB.list.length}`;
    const acts = $('#lbActions'); if (acts) acts.innerHTML = (OFFLINE && it.p ? `<a href="${fileUrl(it.p)}">用本地软件打开源文件 ↗</a>` : '') + (it.p && !OFFLINE ? `<a href="javascript:void(0)" data-copy="${esc(it.p)}">复制源文件路径</a>` : '');
  }
  function closeLB() { $('#lightbox').hidden = true; if ($('#detail').hidden) document.body.classList.remove('lock'); }
  function stepLB(d) { if (!LB.list.length) return; LB.idx = (LB.idx + d + LB.list.length) % LB.list.length; paintLB(); }

  // ---------------------------------------------------------------- ROUTER
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, query] = h.split('?');
    return { path: path || 'home', q: new URLSearchParams(query || '') };
  }
  function applyQuery(q) {
    const g = (k, d) => q.has(k) ? q.get(k) : d;
    if (q.has('q')) state.q = q.get('q'); else if (q.has('type') || q.has('ftype') || q.has('city')) state.q = '';
    if (q.has('type')) state.type = q.get('type');
    if (q.has('ftype')) state.ftype = q.get('ftype');
    if (q.has('from')) state.from = q.get('from');
    if (q.has('to')) state.to = q.get('to');
    if (q.has('city')) state.city = q.get('city');
    if (q.has('sort')) state.sort = q.get('sort');
    if (q.has('fresh')) { state.type = 'all'; state.ftype = 'all'; state.from = ''; state.to = ''; state.city = 'all'; state.q = ''; }
  }
  function route() {
    const { path, q } = parseHash();
    if (path.startsWith('project/')) {
      const p = byId[path.split('/')[1]];
      if (p) {
        if (currentView !== 'project') lastView = currentView;
        currentView = 'project'; renderDetail(p); return;
      }
    }
    $('#detail').hidden = true; document.body.classList.remove('lock');
    const views = ['home', 'gallery', 'types', 'timeline', 'map', 'about'];
    const v = views.includes(path) ? path : 'home';
    if (v === 'gallery') {
      if (currentView !== 'gallery') { applyQuery(q); }
      else if ([...q.keys()].length) applyQuery(q);
      currentView = 'gallery'; lastView = 'gallery'; renderGallery();
    } else {
      currentView = v; lastView = v;
      if (v === 'home') renderHome();
      if (v === 'types') renderTypes();
      if (v === 'timeline') renderTimeline();
      if (v === 'map') renderMap();
      if (v === 'about') renderAbout();
    }
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.view === v));
    closeNav();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // mobile nav
  function openNav() { document.body.classList.add('nav-open'); document.body.classList.add('lock'); $('#scrim').hidden = false; $('#menuBtn').setAttribute('aria-expanded', 'true'); }
  function closeNav() { document.body.classList.remove('nav-open'); if ($('#detail').hidden && $('#lightbox').hidden) document.body.classList.remove('lock'); $('#scrim').hidden = true; const b = $('#menuBtn'); if (b) b.setAttribute('aria-expanded', 'false'); }

  function init() {
    const meta = D.meta || {};
    $('#sProjects').textContent = meta.projects || P.length;
    $('#sFiles').textContent = fmtNum(meta.files || 0);
    $('#sSize').textContent = meta.sizeLabel || '';
    $('#footMeta').textContent = `${OFFLINE ? 'OFFLINE EDITION · ' : ''}生成于 ${meta.generated || ''} · ${P.length} 个项目 · ${fmtNum(meta.files || 0)} 个文件 · ${meta.items || 0} 张预览`;
    const lockBtn = $('#lockBtn'); if (lockBtn) lockBtn.addEventListener('click', () => window.dispatchEvent(new Event('shrike-lock')));
    const lbActs = $('#lbActions'); if (lbActs) lbActs.addEventListener('click', e => { const a = e.target.closest('[data-copy]'); if (!a) return; const t = a.dataset.copy; try { navigator.clipboard.writeText(t); a.textContent = '已复制 ✓'; } catch (x) {} });
    $('#menuBtn').addEventListener('click', openNav);
    $('#sideClose').addEventListener('click', closeNav);
    $('#scrim').addEventListener('click', closeNav);
    $('#mSearchBtn').addEventListener('click', () => { if      (location.hash.startsWith('#/gallery')) { const s = $('#gSearch'); if (s) s.focus(); } else location.hash = '#/gallery'; });
    $('#lbClose').addEventListener('click', closeLB);
    $('#lbPrev').addEventListener('click', () => stepLB(-1));
    $('#lbNext').addEventListener('click', () => stepLB(1));
    $('#lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') closeLB(); });
    document.addEventListener('keydown', e => {
      if (!$('#lightbox').hidden) {
        if (e.key === 'Escape') closeLB();
        if (e.key === 'ArrowLeft') stepLB(-1);
        if (e.key === 'ArrowRight') stepLB(1);
      } else if (!$('#detail').hidden && e.key === 'Escape') closeDetail();
      else if (e.key === 'Escape') closeNav();
    });
    // swipe
    let sx = 0, sy = 0;
    const lb = $('#lightbox');
    lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepLB(dx < 0 ? 1 : -1); else if (dy > 90) closeLB(); }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && currentView === 'gallery' && document.activeElement.tagName !== 'INPUT' && $('#lightbox').hidden && $('#detail').hidden) { e.preventDefault(); const s = $('#gSearch'); if (s) s.focus(); }
    });
    window.addEventListener('hashchange', route);
    route();
  }
  init();
})();
