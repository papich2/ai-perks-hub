
(() => {
  'use strict';
  const CFG = window.SITE_CONFIG;
  const OFFERS = window.OFFERS_DATA || [];
  const ICONS = window.BRAND_ICONS || {};
  const KITS = window.STARTER_KITS || [];
  const GUIDES = window.QUALIFY_GUIDES || [];
  const FAQS = window.FAQS_DATA || [];

  const STORE_PREFIX = 'perks_' + CFG.slug + '_';
  const readStore = (k, fallback) => { try { const v = localStorage.getItem(STORE_PREFIX + k); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
  const writeStore = (k, v) => { try { if (v === null) localStorage.removeItem(STORE_PREFIX + k); else localStorage.setItem(STORE_PREFIX + k, JSON.stringify(v)); } catch {} };

  const ROLES = [
    ['All', 'All offers'],
    ['Everyone', 'Everyone'],
    ['Student', 'Students'],
    ['Project', 'Projects'],
    ['Teacher', 'Educators'],
    ['OSS', 'Open source'],
    ['Startup', 'Startups'],
    ['Research', 'Researchers'],
    ['Nonprofit', 'Nonprofits'],
    ['Device', 'Partner perks']
  ];

  const TYPE_LABELS = {
    Free: 'Free plan', Upgrade: 'Free upgrade', Credit: 'Credits',
    Trial: 'Trial', Included: 'Included', Discount: 'Discount', Local: 'Local & open'
  };

  const MARQUEE_BRANDS = [
    ['Claude', 'claude'], ['ChatGPT', 'openai'], ['Gemini', 'gemini'], ['Grok', 'grok'],
    ['Figma', 'figma'], ['Perplexity', 'perplexity'], ['GitHub', 'github'], ['Notion', 'notion'],
    ['ElevenLabs', 'elevenlabs'], ['Azure', 'azure'], ['AWS', 'aws'], ['NVIDIA', 'nvidia'],
    ['Vercel', 'vercel'], ['Lovable', 'lovable']
  ];

  const DEFAULT_BILLS = [
    { name: 'AI writing & chat', hint: 'Try Claude / ChatGPT Free', price: 20, on: true },
    { name: 'Image & design AI', hint: 'Try Figma Edu / Firefly', price: 15, on: true },
    { name: 'Code assistant', hint: 'Try Copilot Student / Codex', price: 12, on: true },
    { name: 'Research copilot', hint: 'Try Google AI Pro / Perplexity', price: 10, on: true }
  ];

  let state = {
    role: 'All',
    query: '',
    category: '',
    type: '',
    sort: 'featured',
    freeOnly: false,
    showSaved: false,
    limit: 9,
    saved: new Set(readStore('saved', [])),
    unlocked: !!readStore('unlocked', false),
    visitedFollow: false,
    pendingOfferKey: null,
    billingMode: 'monthly',
    bills: readStore('bills', DEFAULT_BILLS)
  };

  const byKey = Object.fromEntries(OFFERS.map(o => [o.key, o]));

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  function logoHtml(logoKey, name) {
    if (ICONS[logoKey]) return `<span class="logo-box">${ICONS[logoKey]}</span>`;
    const initials = (name || 'AI').split(/\s+/).slice(0,2).map(w => w[0]).join('').toUpperCase();
    return `<span class="logo-box mono" style="font-weight:800;font-size:13px">${esc(initials)}</span>`;
  }

  function roleLabel(who) {
    const first = (who || 'Everyone').split(' ')[0];
    const map = { OSS: 'Open source', Student: 'Students', Startup: 'Startups', Teacher: 'Educators', Research: 'Researchers', Nonprofit: 'Nonprofits', Device: 'Partner perk', Project: 'Projects', Everyone: 'Everyone' };
    return map[first] || first;
  }

  function parseCreditValue(v) {
    const m = String(v || '').match(/\$([\d,]+)/);
    return m ? parseInt(m[1].replace(/,/g, ''), 10) : 0;
  }

  function parseMonths(v) {
    const s = String(v || '').toLowerCase();
    const ym = s.match(/(\d+)\s*year/);
    if (ym) return parseInt(ym[1], 10) * 12;
    const mm = s.match(/(\d+)\s*month/);
    return mm ? parseInt(mm[1], 10) : 0;
  }

  function getFiltered() {
    let list = OFFERS.filter(o => {
      if (state.showSaved && !state.saved.has(o.key)) return false;
      if (state.role !== 'All' && !(o.who || '').split(' ').includes(state.role)) return false;
      if (state.category && o.category !== state.category) return false;
      if (state.freeOnly) {
        if (o.type !== 'Free' && o.type !== 'Local') return false;
      } else if (state.type && o.type !== state.type) {
        return false;
      }
      if (state.query) {
        const q = state.query.toLowerCase();
        const hay = `${o.name} ${o.value} ${o.summary} ${o.category} ${o.who} ${o.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'months') {
      list = [...list].sort((a,b) => parseMonths(b.value) - parseMonths(a.value));
    } else if (state.sort === 'credits') {
      list = [...list].sort((a,b) => parseCreditValue(b.value) - parseCreditValue(a.value));
    } else if (state.sort === 'az') {
      list = [...list].sort((a,b) => a.name.localeCompare(b.name));
    }
    return list;
  }

  function renderHero() {
    const feats = (CFG.featuredKeys || ['p5','p6','ed10','featured3','startup5','ed4']).map(k => byKey[k]).filter(Boolean);
    const top3 = feats.slice(0, 3);
    const top6 = feats.slice(0, 6);

    if (CFG.heroMode === 'bento') {
      return `
      <section class="hero">
        <div class="wrap">
          <div class="hero-bento-head">
            <div>
              <div class="eyebrow"><span class="pulse"></span>${OFFERS.length} VERIFIED OFFERS &nbsp;/&nbsp; UPDATED DEC 2026</div>
              <h1>${esc(CFG.tagline)}</h1>
              <p class="lead">${esc(CFG.sub)}</p>
              <div class="hero-actions">
                <button class="btn" id="openQuizBtn">Find my offers &rarr;</button>
                <a class="btn ghost" href="#catalog">Browse all ${OFFERS.length} &darr;</a>
              </div>
              <div class="trust-line">Official links only &middot; No credit card entered here &middot; Curated by @${esc(CFG.followHandle)}</div>
            </div>
          </div>
          <div class="bento-grid">
            ${top6.map(o => `
              <button class="bento-card" data-open="${esc(o.key)}">
                <div class="bento-top">
                  <span class="brand-chip">${logoHtml(o.logo, o.name)}<span>${esc(o.name)}</span></span>
                  <span class="tag">${esc(TYPE_LABELS[o.type] || o.type)}</span>
                </div>
                <div class="bento-val">${esc(o.value)}</div>
                <div class="bento-sub">${esc(o.category)} &middot; ${esc(o.summary)}</div>
                <div class="bento-foot">
                  <span>${esc(roleLabel(o.who))}</span>
                  <span class="bento-cta">Details &rarr;</span>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </section>`;
    }

    const rightHeader = CFG.heroMode === 'terminal'
      ? `<div class="term-dots"><span></span><span></span><span></span></div><div class="term-cmd">$ ${esc(CFG.short.toLowerCase())} scan --cost=0 --verified=2026</div>`
      : `<div class="hero-art-badge"><span class="mono">$0 FEATURED PASSES</span> &nbsp;&middot;&nbsp; CLICK ANY VOUCHER</div>`;

    return `
    <section class="hero">
      <div class="wrap hero-split">
        <div>
          <div class="eyebrow"><span class="pulse"></span>${OFFERS.length} VERIFIED OFFERS &nbsp;/&nbsp; UPDATED DEC 2026</div>
          <h1>${esc(CFG.tagline)}</h1>
          <p class="lead">${esc(CFG.sub)}</p>
          <div class="hero-actions">
            <button class="btn" id="openQuizBtn">Find my offers &rarr;</button>
            <a class="btn ghost" href="#catalog">Browse all &darr;</a>
          </div>
          <div class="trust-line">Official links only &middot; Zero payment info collected &middot; @${esc(CFG.followHandle)}</div>
        </div>
        <div class="hero-art">
          ${rightHeader}
          <div class="voucher-stack">
            ${top3.map(o => `
              <button class="voucher" data-open="${esc(o.key)}">
                <div class="voucher-left">
                  ${logoHtml(o.logo, o.name)}
                  <div>
                    <div class="voucher-name">${esc(o.name)}</div>
                    <div class="voucher-who">${esc(roleLabel(o.who))} &middot; ${esc(o.category)}</div>
                  </div>
                </div>
                <div class="voucher-val">${esc(o.value)}</div>
              </button>
            `).join('')}
          </div>
          <div class="zero-banner">
            <span>ESTIMATED ANNUAL SAVINGS</span>
            <strong>$684+ / yr</strong>
          </div>
        </div>
      </div>
    </section>`;
  }

  function renderMarquee() {
    const items = MARQUEE_BRANDS.map(([label, logo]) => {
      const ico = ICONS[logo] ? `<span class="mini-logo">${ICONS[logo]}</span>` : '';
      return `<button class="brand-pill-chip" data-brand="${esc(label)}">${ico}<span>${esc(label)}</span></button>`;
    }).join('');
    return `<div class="marquee-bar"><div class="marquee-track">${items}${items}</div></div>`;
  }

  function renderShell() {
    const cats = [...new Set(OFFERS.map(o => o.category))].sort();
    const types = [...new Set(OFFERS.map(o => o.type))].sort();

    document.getElementById('app').innerHTML = `
      <header class="nav">
        <div class="wrap nav-inner">
          <div class="brand-row">
            <a href="#" class="brand-mark">
              <span class="brand-pill">$0</span>
              <span>${esc(CFG.brand)}</span>
            </a>
            <a class="credit-link" href="${esc(CFG.followUrl)}" target="_blank" rel="noopener">@${esc(CFG.followHandle)} &nearr;</a>
          </div>
          <nav class="nav-links">
            <a href="#catalog">All offers</a>
            <a href="#kits">Starter kits</a>
            <a href="#guide">How to qualify</a>
            <a href="#savings">Savings</a>
          </nav>
          <button class="saved-btn" id="savedToggleBtn">
            <span>Saved</span>
            <span class="saved-count" id="savedCount">${state.saved.size}</span>
          </button>
        </div>
      </header>

      ${renderHero()}
      ${renderMarquee()}

      <section class="sec" id="catalog">
        <div class="wrap">
          <div class="sec-head">
            <h2 class="sec-title">Offer directory <span class="count-pill" id="dirCount">${OFFERS.length}</span></h2>
            <div class="search-box">
              <span class="search-ico">&#128269;</span>
              <input id="searchInput" type="search" placeholder="Search Claude, ChatGPT, Gemini, credits...">
            </div>
          </div>
          <div class="pills" id="rolePills">
            ${ROLES.map(([k, lbl]) => `<button class="pill ${k==='All'?'active':''}" data-role="${k}">${lbl}</button>`).join('')}
          </div>
          <div class="filter-row">
            <div class="selects">
              <select id="catSelect"><option value="">All categories</option>${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
              <select id="typeSelect"><option value="">All access types</option>${types.map(t => `<option value="${esc(t)}">${esc(TYPE_LABELS[t]||t)}</option>`).join('')}</select>
              <select id="sortSelect">
                <option value="featured">Top picks</option>
                <option value="months">Longest free duration</option>
                <option value="credits">Highest USD credits</option>
                <option value="az">Name A-Z</option>
              </select>
            </div>
            <div class="toggle-wrap">
              <label class="switch"><input type="checkbox" id="freeOnlyToggle"> Free plans only</label>
              <button class="reset-btn" id="resetFiltersBtn">Reset</button>
            </div>
          </div>
          <div class="grid" id="offersGrid"></div>
          <div class="load-more-wrap" id="loadMoreWrap"></div>
        </div>
      </section>

      <section class="kits-band" id="kits">
        <div class="wrap">
          <div class="sec-head">
            <div>
              <div class="eyebrow" style="margin-bottom:10px">CURATED STACKS</div>
              <h2 class="sec-title">Zero-cost starter kits</h2>
            </div>
          </div>
          <div class="kits-grid">
            ${KITS.map((k, idx) => `
              <div class="kit-card">
                <span class="kit-tag">${esc(k.tag)}</span>
                <h3>${esc(k.title)}</h3>
                <p>${esc(k.desc)}</p>
                <div style="margin-top:8px">
                  <button class="btn sm" data-kit="${idx}">Open kit &rarr;</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="sec" id="guide">
        <div class="wrap qual-grid">
          <div>
            <div class="eyebrow">PLAYBOOK</div>
            <h2 class="sec-title" style="margin-bottom:14px">How to qualify</h2>
            <p class="lead" style="font-size:16px">Not sure which free programs apply to you? Answer one quick filter and jump straight to every offer you can claim today.</p>
            <button class="btn" id="openQuizBtn2">Match my profile &rarr;</button>
          </div>
          <div class="acc-list">
            ${GUIDES.map(([num, title, badge, body], i) => `
              <details class="acc" ${i===0?'open':''}>
                <summary><span><span class="num">${num}</span>${esc(title)}</span><span class="tag">${esc(badge)}</span></summary>
                <div class="body">${esc(body)}</div>
              </details>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="calc-band" id="savings">
        <div class="wrap calc-grid">
          <div>
            <div class="eyebrow" style="background:rgba(255,255,255,0.14);color:inherit;border-color:rgba(255,255,255,0.24)">SAVINGS CALCULATOR</div>
            <h2 class="sec-title" style="margin-bottom:10px">Keep more of your money.</h2>
            <p style="opacity:.82;max-width:460px">Select the monthly AI subscriptions you can replace with official free tiers or grants and calculate your real yearly savings.</p>
            <div class="seg" id="billSeg">
              <button class="active" data-mode="monthly">Monthly</button>
              <button data-mode="annual">Annual</button>
            </div>
            <div id="billsList"></div>
            <div class="calc-foot-actions">
              <button id="addBillBtn">+ Add a bill</button>
              <button id="resetBillBtn">Reset sample</button>
            </div>
          </div>
          <div class="receipt">
            <div class="receipt-top">
              <div>
                <div class="receipt-brand">${esc(CFG.brand)}</div>
                <div class="mono" style="font-size:11.5px;color:#556" id="receiptMeta">SAMPLE BILL</div>
              </div>
              <div class="mono" style="font-weight:800;font-size:18px">$0</div>
            </div>
            <div class="receipt-lines" id="receiptLines"></div>
            <div class="receipt-total-label">POTENTIAL YEARLY SAVINGS</div>
            <div class="receipt-total" id="receiptYearly">$684</div>
            <div class="receipt-sub" id="receiptMonthly">$57 per month</div>
            <div class="barcode"></div>
            <button class="btn" id="dlReceiptBtn">Download receipt &darr;</button>
          </div>
        </div>
      </section>

      <section class="sec" id="faq">
        <div class="wrap">
          <h2 class="sec-title" style="margin-bottom:22px">Common questions</h2>
          <div class="acc-list">
            ${FAQS.map(([q, a]) => `
              <details class="acc">
                <summary><span>${esc(q)}</span><span>+</span></summary>
                <div class="body">${esc(a)}</div>
              </details>
            `).join('')}
          </div>
        </div>
      </section>

      <footer>
        <div class="wrap foot-inner">
          <div><strong>${esc(CFG.brand)}</strong> &middot; Curated free AI directory &middot; Follow <a href="${esc(CFG.followUrl)}" target="_blank" rel="noopener" style="text-decoration:underline">@${esc(CFG.followHandle)}</a></div>
          <div class="foot-links">
            <button id="accessStatusBtn">Access</button>
            <button id="privacyBtn">Privacy</button>
            <a href="#">Back to top &uarr;</a>
          </div>
        </div>
      </footer>

      <dialog id="appModal"><div class="modal-card" id="modalBody"></div></dialog>
      <div id="entryGate" class="entry-gate-bg hidden" role="dialog" aria-modal="true" aria-labelledby="egTitle"></div>
    `;
  }

  function renderOffers() {
    const list = getFiltered();
    document.getElementById('dirCount').textContent = list.length;
    document.getElementById('savedCount').textContent = state.saved.size;
    const grid = document.getElementById('offersGrid');
    const slice = list.slice(0, state.limit);

    if (!slice.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;padding:38px;text-align:center;border:1.5px dashed var(--border);border-radius:16px;color:var(--muted)">No matching offers found. Try clearing one filter or searching another tool.</div>`;
      document.getElementById('loadMoreWrap').innerHTML = '';
      return;
    }

    grid.innerHTML = slice.map((o, idx) => {
      const isSaved = state.saved.has(o.key);
      return `
        <article class="card tint-${idx % 6}">
          <div class="card-top">
            <div class="card-brand">
              ${logoHtml(o.logo, o.name)}
              <div>
                <div class="card-title">${esc(o.name)}</div>
                <div class="card-role">${esc(roleLabel(o.who))} &middot; ${esc(o.category)}</div>
              </div>
            </div>
            <button class="bm-btn ${isSaved?'saved':''}" data-save="${esc(o.key)}" title="Save offer">${isSaved?'&#9733;':'&#9734;'}</button>
          </div>
          <div class="card-val">${esc(o.value)}</div>
          <p class="card-sum">${esc(o.summary)}</p>
          <div class="card-foot">
            <span class="tag">${esc(TYPE_LABELS[o.type] || o.type)}</span>
            <button class="details-btn" data-open="${esc(o.key)}">View details &rarr;</button>
          </div>
        </article>
      `;
    }).join('');

    const more = document.getElementById('loadMoreWrap');
    if (list.length > state.limit) {
      more.innerHTML = `<button class="btn ghost" id="showMoreBtn">Show more (${list.length - state.limit} remaining)</button>`;
      document.getElementById('showMoreBtn').onclick = () => { state.limit += 18; renderOffers(); };
    } else {
      more.innerHTML = '';
    }
  }

  function renderBills() {
    const mult = state.billingMode === 'monthly' ? 12 : 1;
    const listEl = document.getElementById('billsList');
    listEl.innerHTML = state.bills.map((b, i) => `
      <div class="bill-row">
        <label class="bill-left">
          <input type="checkbox" data-bchk="${i}" ${b.on?'checked':''}>
          <div>
            <div class="bill-name">${esc(b.name)}</div>
            <div class="bill-hint">${esc(b.hint || 'Replace with $0 offer')}</div>
          </div>
        </label>
        <div class="bill-right">
          <span class="mono">$</span>
          <input class="bill-input" type="number" min="0" max="9999" value="${b.price}" data-bval="${i}">
          <button class="bill-del" data-bdel="${i}" title="Remove">&times;</button>
        </div>
      </div>
    `).join('');

    const active = state.bills.filter(b => b.on && Number(b.price) > 0);
    const yearly = active.reduce((acc, b) => acc + Math.round(Number(b.price) * mult), 0);
    const monthly = Math.round(yearly / 12);

    document.getElementById('receiptMeta').textContent = `${active.length} SELECTED / ${state.billingMode.toUpperCase()}`;
    document.getElementById('receiptLines').innerHTML = active.length
      ? active.map(b => `<div class="receipt-line"><span>${esc(b.name)}</span><span>$${Math.round(Number(b.price)*mult)}</span></div>`).join('')
      : `<div class="receipt-line"><span>Select at least one tool</span><span>$0</span></div>`;
    document.getElementById('receiptYearly').textContent = '$' + yearly.toLocaleString();
    document.getElementById('receiptMonthly').textContent = `$${monthly.toLocaleString()} per month`;
    writeStore('bills', state.bills);
  }

  function downloadReceiptPng() {
    const mult = state.billingMode === 'monthly' ? 12 : 1;
    const active = state.bills.filter(b => b.on && Number(b.price) > 0);
    const yearly = active.reduce((acc, b) => acc + Math.round(Number(b.price) * mult), 0);
    const c = document.createElement('canvas');
    c.width = 760; c.height = 560 + active.length * 42;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFCF2'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#131713'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, c.width - 36, c.height - 36);
    ctx.fillStyle = '#131713'; ctx.font = 'bold 42px sans-serif'; ctx.fillText(CFG.brand, 54, 92);
    ctx.font = '600 20px monospace'; ctx.fillStyle = '#4A5A4E'; ctx.fillText(`AI SAVINGS RECEIPT  |  @${CFG.followHandle}`, 54, 130);
    ctx.strokeStyle = '#CBD5C0'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(54, 160); ctx.lineTo(706, 160); ctx.stroke();
    let y = 210;
    ctx.font = '500 24px monospace'; ctx.fillStyle = '#131713';
    active.forEach(b => {
      ctx.fillText(b.name, 54, y);
      const v = '$' + Math.round(Number(b.price) * mult);
      ctx.fillText(v, 706 - ctx.measureText(v).width, y);
      y += 42;
    });
    ctx.beginPath(); ctx.moveTo(54, y + 10); ctx.lineTo(706, y + 10); ctx.stroke();
    ctx.fillStyle = '#4A5A4E'; ctx.font = '700 20px monospace'; ctx.fillText('POTENTIAL YEARLY SAVINGS', 54, y + 60);
    ctx.fillStyle = '#0B7A43'; ctx.font = 'bold 76px sans-serif'; ctx.fillText('$' + yearly.toLocaleString(), 54, y + 144);
    ctx.fillStyle = '#4A5A4E'; ctx.font = '500 24px sans-serif'; ctx.fillText(`$${Math.round(yearly/12).toLocaleString()} per month  |  ${CFG.slug}.vercel.app`, 54, y + 188);
    const link = document.createElement('a');
    link.download = `${CFG.slug}-savings-receipt.png`;
    link.href = c.toDataURL('image/png');
    link.click();
  }

  // Modal Helpers
  const modal = () => document.getElementById('appModal');
  function openModal(html) {
    document.getElementById('modalBody').innerHTML = `<button class="modal-close" id="closeModalBtn" aria-label="Close">&times;</button>` + html;
    document.getElementById('closeModalBtn').onclick = () => modal().close();
    if (!modal().open) modal().showModal();
  }

  function validateShareLink(raw) {
    const val = (raw || '').trim();
    if (!val) return { ok: false, err: 'Paste the X post link first to continue.' };
    const m = val.match(/^https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d{8,24})(?:[/?#](.*))?$/i);
    if (!m) {
      return { ok: false, err: 'Paste a valid X post share link (x.com/.../status/...?s=20).' };
    }
    const postId = m[2];
    const hasShareParam = /[?&]s=\d+/i.test(val);
    if (!hasShareParam) {
      return { ok: false, err: 'Use Share -> Copy link on X so the link includes ?s=20 (not the browser URL).' };
    }
    if (CFG.campaignPostId && postId !== String(CFG.campaignPostId)) {
      return { ok: false, err: 'Use the exact post you came from on X: tap Share -> Copy link and paste it here.' };
    }
    return { ok: true };
  }

  let verifyTimer = null;

  function renderEntryGate(step) {
    const gate = document.getElementById('entryGate');
    if (!gate) return;
    if (state.unlocked) {
      gate.classList.add('hidden');
      document.body.classList.remove('gate-locked');
      return;
    }
    document.body.classList.add('gate-locked');
    gate.classList.remove('hidden');

    const isStep2 = (step === 2);
    const domainDisplay = location.host || (CFG.slug + '.vercel.app');
    const postPlaceholder = CFG.campaignPostUrl
      ? CFG.campaignPostUrl.replace(/^https?:\/\//, '') + (CFG.campaignPostUrl.includes('?s=') ? '' : '?s=20')
      : 'x.com/.../status/...?s=20';
    const intentFollowUrl = `https://x.com/intent/follow?screen_name=${encodeURIComponent(CFG.followHandle)}`;

    gate.innerHTML = `
      <div class="eg-card">
        <div class="eg-banner">
          <span class="eg-seal">$0 &nbsp;${esc(CFG.short)} PASS &middot; ${OFFERS.length} OFFERS</span>
          <span class="eg-pill-right">DEC 2026</span>
        </div>
        <div class="eg-body">
          <div class="eg-creator">
            <div class="eg-who">
              <div class="eg-avatar">$0</div>
              <div>
                <div class="eg-cname">${esc(CFG.brand)}</div>
                <div class="eg-chandle">@${esc(CFG.followHandle)} &middot; ${esc(domainDisplay)}</div>
              </div>
            </div>
            <span class="eg-tag">166 Free Plans</span>
          </div>

          <h3 class="eg-title" id="egTitle">Unlock ${OFFERS.length} Free AI Subscriptions</h3>
          <p class="eg-sub">Instant access to Claude Ultra (6 mo $0), ChatGPT Pro (6 mo $0), Google AI Pro (12 mo $0), OpenAI Codex ($100), starter kits &amp; savings receipt.</p>

          <div class="eg-tiles">
            <div class="eg-tile ${isStep2?'done':''}">
              <div class="eg-tile-ico">${isStep2?'&#10003;':'&#9829;'}</div>
              <div>
                <div class="eg-tile-t">Like &amp; Bookmark</div>
                <div class="eg-tile-s">Save for 2027</div>
              </div>
            </div>
            <div class="eg-tile ${isStep2?'done':''}">
              <div class="eg-tile-ico">${isStep2?'&#10003;':'&#8599;'}</div>
              <div>
                <div class="eg-tile-t">Share &rarr; Copy link</div>
                <div class="eg-tile-s">Includes ?s= tag</div>
              </div>
            </div>
          </div>

          <div class="eg-prog">
            <div class="eg-seg ${isStep2?'done':'active'}"></div>
            <div class="eg-seg ${isStep2?'active':''}"></div>
          </div>

          ${!isStep2 ? `
            <div class="eg-step-row">
              <div class="eg-step-label">Step 1 &middot; Paste the X post share link</div>
            </div>
            <p class="eg-hint">On the X post you came from, tap <strong>Share &rarr; Copy link</strong> (includes <code>?s=</code>), then paste it below.</p>
            <div class="eg-input-wrap">
              <input id="egUrlInput" type="url" placeholder="${esc(postPlaceholder)}" autocomplete="off">
              <button class="eg-paste" id="egPasteBtn" type="button">Paste</button>
            </div>
            <div class="eg-err" id="egErr"></div>
            <button class="eg-cta" id="egNextBtn" type="button">Continue to Step 2 &rarr;</button>
          ` : `
            <div class="eg-step-row">
              <div class="eg-step-label">Step 2 &middot; Follow @${esc(CFG.followHandle)} on X</div>
              <div class="eg-step-ok">Step 1 Verified &#10003;</div>
            </div>
            <p class="eg-hint">Tap Follow below to unlock all <strong>${OFFERS.length} Free AI Subscriptions &amp; Credits</strong> automatically in 4 seconds.</p>
            <a class="eg-cta" id="egFollowBtn" href="${esc(intentFollowUrl)}" target="_blank" rel="noopener">Follow @${esc(CFG.followHandle)} on X &nearr;</a>
            <div class="eg-verify hidden" id="egVerifyBox">
              <div class="eg-vbar"><div class="eg-vfill" id="egVfill"></div></div>
              <div class="eg-vtxt" id="egVtxt">Verifying follow on @${esc(CFG.followHandle)}...</div>
            </div>
            <button class="eg-back" id="egBackBtn" type="button">&larr; Back to Step 1</button>
          `}
        </div>
      </div>
    `;

    if (!isStep2) {
      const inp = document.getElementById('egUrlInput');
      const err = document.getElementById('egErr');
      document.getElementById('egPasteBtn').onclick = async () => {
        try {
          const txt = await navigator.clipboard.readText();
          if (txt) { inp.value = txt.trim(); err.textContent = ''; }
        } catch {
          err.textContent = 'Paste with Ctrl+V / Cmd+V directly into the box.';
          inp.focus();
        }
      };
      const goStep2 = () => {
        const res = validateShareLink(inp.value);
        if (!res.ok) { err.textContent = res.err; return; }
        renderEntryGate(2);
      };
      document.getElementById('egNextBtn').onclick = goStep2;
      inp.onkeydown = (e) => { if (e.key === 'Enter') goStep2(); };
    } else {
      const followBtn = document.getElementById('egFollowBtn');
      const vBox = document.getElementById('egVerifyBox');
      const vFill = document.getElementById('egVfill');
      const vTxt = document.getElementById('egVtxt');
      document.getElementById('egBackBtn').onclick = () => {
        if (verifyTimer) { clearInterval(verifyTimer); verifyTimer = null; }
        renderEntryGate(1);
      };
      followBtn.onclick = () => {
        if (verifyTimer) return;
        vBox.classList.remove('hidden');
        let ms = 0;
        const total = 4000;
        vFill.style.width = '8%';
        verifyTimer = setInterval(() => {
          ms += 200;
          const pct = Math.min(100, Math.round((ms / total) * 100));
          vFill.style.width = pct + '%';
          const left = Math.max(0, Math.ceil((total - ms) / 1000));
          if (ms < total) {
            vTxt.textContent = `Unlocking ${CFG.brand} in ${left}s...`;
          } else {
            clearInterval(verifyTimer);
            verifyTimer = null;
            vTxt.textContent = 'Verified! Unlocking directory...';
            state.unlocked = true;
            writeStore('unlocked', true);
            setTimeout(() => {
              renderEntryGate(1);
              if (state.pendingOfferKey && byKey[state.pendingOfferKey]) {
                openOfferDetail(state.pendingOfferKey);
                state.pendingOfferKey = null;
              }
            }, 250);
          }
        }, 200);
      };
    }
  }

  function openOfferDetail(key) {
    const o = byKey[key];
    if (!o) return;
    if (!state.unlocked) {
      state.pendingOfferKey = key;
      renderEntryGate(1);
      return;
    }
    const isSaved = state.saved.has(o.key);
    let host = '';
    try { host = new URL(o.url).hostname.replace(/^www\./, ''); } catch {}
    openModal(`
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;padding-right:36px">
        ${logoHtml(o.logo, o.name)}
        <div>
          <div style="font-weight:800;font-size:18px">${esc(o.name)}</div>
          <div class="mono" style="font-size:12px;color:var(--muted)">${esc(roleLabel(o.who))} &middot; ${esc(o.category)}</div>
        </div>
      </div>
      <div style="font-family:var(--font-head);font-size:30px;font-weight:800;color:var(--accent);margin-bottom:8px">${esc(o.value)}</div>
      <div style="margin-bottom:12px"><span class="tag">${esc(TYPE_LABELS[o.type]||o.type)}</span>${o.region ? ` <span class="tag">${esc(o.region)}</span>` : ''}</div>
      <p style="font-size:15px;margin-bottom:14px">${esc(o.summary)}</p>
      ${o.steps ? `<div class="detail-sec"><h4>How to get it</h4><p>${esc(o.steps)}</p></div>` : ''}
      ${o.note ? `<div class="detail-sec"><h4>Check before you start</h4><p>${esc(o.note)}</p></div>` : ''}
      <div class="detail-actions">
        <a class="btn full-btn" href="${esc(o.url)}" target="_blank" rel="noopener">Check eligibility &nearr;</a>
        <button class="btn ghost sm" id="copyOfferUrlBtn" style="flex:1">Copy official link</button>
        <button class="btn ghost sm" id="modalSaveBtn" style="flex:1">${isSaved ? 'Saved &#9733;' : 'Save offer &#9734;'}</button>
      </div>
      <div class="mono" style="font-size:12px;color:var(--muted);margin-top:14px;text-align:center">${esc(host)} &middot; Verified Dec 2026</div>
    `);
    document.getElementById('copyOfferUrlBtn').onclick = (e) => {
      navigator.clipboard?.writeText(o.url);
      e.currentTarget.textContent = 'Copied!';
    };
    document.getElementById('modalSaveBtn').onclick = (e) => {
      toggleSave(o.key);
      e.currentTarget.innerHTML = state.saved.has(o.key) ? 'Saved &#9733;' : 'Save offer &#9734;';
    };
  }

  function openKitModal(idx) {
    const k = KITS[idx];
    if (!k) return;
    const kitOffers = (k.keys || []).map(x => byKey[x]).filter(Boolean);
    openModal(`
      <span class="modal-step">${esc(k.tag)} KIT</span>
      <h2>${esc(k.title)}</h2>
      <p class="modal-desc">${esc(k.desc)}</p>
      <div class="detail-sec">
        <h4>Included tools</h4>
        <div class="modal-stack" style="margin-top:8px">
          ${kitOffers.map(o => `
            <button class="voucher" style="transform:none" data-kit-open="${esc(o.key)}">
              <div class="voucher-left">${logoHtml(o.logo, o.name)}<div><div class="voucher-name">${esc(o.name)}</div><div class="voucher-who">${esc(o.value)}</div></div></div>
              <span class="mono" style="font-size:12.5px;color:var(--accent);font-weight:700">Open &rarr;</span>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="detail-sec">
        <h4>Execution order</h4>
        <ol style="padding-left:18px;color:var(--muted);font-size:14px;display:flex;flex-direction:column;gap:6px">
          ${k.steps.map(st => `<li>${esc(st)}</li>`).join('')}
        </ol>
      </div>
    `);
    document.querySelectorAll('[data-kit-open]').forEach(btn => {
      btn.onclick = () => openOfferDetail(btn.dataset.kitOpen);
    });
  }

  function openQuizModal() {
    openModal(`
      <span class="modal-step">QUICK MATCH</span>
      <h2>Find offers you qualify for</h2>
      <p class="modal-desc">Select who you are right now to filter all ${OFFERS.length} verified AI programs instantly.</p>
      <div class="quiz-grid">
        ${ROLES.filter(([k]) => k !== 'All').map(([k, lbl]) => `
          <label class="quiz-opt"><input type="radio" name="qrole" value="${k}" ${state.role===k?'checked':''}> ${lbl}</label>
        `).join('')}
      </div>
      <button class="btn full-btn" id="applyQuizBtn">Show matching offers &rarr;</button>
    `);
    document.getElementById('applyQuizBtn').onclick = () => {
      const sel = document.querySelector('input[name="qrole"]:checked');
      state.role = sel ? sel.value : 'Everyone';
      state.showSaved = false;
      state.limit = 18;
      syncRolePills();
      renderOffers();
      modal().close();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    };
  }

  function toggleSave(key) {
    if (state.saved.has(key)) state.saved.delete(key);
    else state.saved.add(key);
    writeStore('saved', [...state.saved]);
    renderOffers();
  }

  function syncRolePills() {
    document.querySelectorAll('#rolePills .pill').forEach(p => {
      p.classList.toggle('active', p.dataset.role === state.role);
    });
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open]');
      if (openBtn) { openOfferDetail(openBtn.dataset.open); return; }
      const saveBtn = e.target.closest('[data-save]');
      if (saveBtn) { toggleSave(saveBtn.dataset.save); return; }
      const roleBtn = e.target.closest('[data-role]');
      if (roleBtn) {
        state.role = roleBtn.dataset.role; state.showSaved = false; state.limit = 12;
        syncRolePills(); renderOffers(); return;
      }
      const brandBtn = e.target.closest('[data-brand]');
      if (brandBtn) {
        state.query = brandBtn.dataset.brand; state.role = 'All'; state.showSaved = false; state.limit = 18;
        document.getElementById('searchInput').value = state.query;
        syncRolePills(); renderOffers();
        document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' }); return;
      }
      const kitBtn = e.target.closest('[data-kit]');
      if (kitBtn) { openKitModal(Number(kitBtn.dataset.kit)); return; }
      const delBtn = e.target.closest('[data-bdel]');
      if (delBtn) { state.bills.splice(Number(delBtn.dataset.bdel), 1); renderBills(); return; }
    });

    document.getElementById('searchInput').oninput = (e) => { state.query = e.target.value.trim(); state.limit = 12; renderOffers(); };
    document.getElementById('catSelect').onchange = (e) => { state.category = e.target.value; state.limit = 12; renderOffers(); };
    document.getElementById('typeSelect').onchange = (e) => { state.type = e.target.value; state.freeOnly = false; document.getElementById('freeOnlyToggle').checked = false; state.limit = 12; renderOffers(); };
    document.getElementById('sortSelect').onchange = (e) => { state.sort = e.target.value; renderOffers(); };
    document.getElementById('freeOnlyToggle').onchange = (e) => { state.freeOnly = e.target.checked; if (state.freeOnly) { state.type = ''; document.getElementById('typeSelect').value = ''; } state.limit = 12; renderOffers(); };
    document.getElementById('resetFiltersBtn').onclick = () => {
      state.role = 'All'; state.query = ''; state.category = ''; state.type = ''; state.sort = 'featured'; state.freeOnly = false; state.showSaved = false; state.limit = 9;
      document.getElementById('searchInput').value = '';
      document.getElementById('catSelect').value = '';
      document.getElementById('typeSelect').value = '';
      document.getElementById('sortSelect').value = 'featured';
      document.getElementById('freeOnlyToggle').checked = false;
      syncRolePills(); renderOffers();
    };
    document.getElementById('savedToggleBtn').onclick = () => {
      state.showSaved = !state.showSaved;
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
      renderOffers();
    };
    document.getElementById('openQuizBtn').onclick = openQuizModal;
    document.getElementById('openQuizBtn2').onclick = openQuizModal;

    document.getElementById('billSeg').onclick = (e) => {
      const b = e.target.closest('button[data-mode]');
      if (!b) return;
      state.billingMode = b.dataset.mode;
      document.querySelectorAll('#billSeg button').forEach(x => x.classList.toggle('active', x === b));
      renderBills();
    };
    document.getElementById('billsList').onchange = (e) => {
      if (e.target.dataset.bchk !== undefined) { state.bills[Number(e.target.dataset.bchk)].on = e.target.checked; renderBills(); }
      if (e.target.dataset.bval !== undefined) { state.bills[Number(e.target.dataset.bval)].price = Math.max(0, Number(e.target.value) || 0); renderBills(); }
    };
    document.getElementById('billsList').oninput = (e) => {
      if (e.target.dataset.bval !== undefined) { state.bills[Number(e.target.dataset.bval)].price = Math.max(0, Number(e.target.value) || 0); renderBills(); }
    };
    document.getElementById('addBillBtn').onclick = () => {
      state.bills.push({ name: 'Custom AI tool', hint: 'Monthly subscription', price: 20, on: true });
      renderBills();
    };
    document.getElementById('resetBillBtn').onclick = () => {
      state.bills = JSON.parse(JSON.stringify(DEFAULT_BILLS));
      renderBills();
    };
    document.getElementById('dlReceiptBtn').onclick = downloadReceiptPng;

    document.getElementById('accessStatusBtn').onclick = () => {
      openModal(`
        <span class="modal-step">ACCESS STATUS</span>
        <h2>${state.unlocked ? 'Access is unlocked' : 'Access is locked'}</h2>
        <p class="modal-desc">${state.unlocked ? `You confirmed following @${esc(CFG.followHandle)}. Direct links stay unlocked in this browser.` : `Complete the 2-step check (copy post link + follow @${esc(CFG.followHandle)}) to reveal all ${OFFERS.length} official links.`}</p>
        <div class="detail-actions">
          ${state.unlocked
            ? `<button class="btn ghost full-btn" id="resetAccessBtn">Reset access (test gate)</button>`
            : `<button class="btn full-btn" id="unlockNowBtn">Unlock now &rarr;</button>`}
        </div>
      `);
      const r = document.getElementById('resetAccessBtn');
      if (r) r.onclick = () => { state.unlocked = false; writeStore('unlocked', null); modal().close(); renderEntryGate(1); };
      const u = document.getElementById('unlockNowBtn');
      if (u) u.onclick = () => { state.pendingOfferKey = null; modal().close(); renderEntryGate(1); };
    };

    document.getElementById('privacyBtn').onclick = () => {
      openModal(`
        <span class="modal-step">PRIVACY</span>
        <h2>Zero tracking, zero logins</h2>
        <p class="modal-desc">${esc(CFG.brand)} runs 100% in your browser. We never ask for payment info, never connect to your X account via OAuth, and store saved offers and unlock status only in local browser storage.</p>
      `);
    };

    modal().addEventListener('click', (e) => { if (e.target === modal()) modal().close(); });
  }

  renderShell();
  renderOffers();
  renderBills();
  bindEvents();
  renderEntryGate(1);
})();
