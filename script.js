const $ = s => document.querySelector(s);

/* ---------------- settings ---------------- */
const CFG_KEY = 'kun4l-config', CHATS_KEY = 'kun4l-chats', CUR_KEY = 'kun4l-current', BANNER_KEY = 'kun4l-banner-hidden';
const PRESETS = {
  pollinations: {name:'Pollinations', desc:'Free · no key needed', tag:'FREE', base:'https://text.pollinations.ai/openai', model:'openai-fast'},
  openai:       {name:'OpenAI', desc:'gpt-4o-mini · key needed', base:'https://api.openai.com/v1', model:'gpt-4o-mini'},
  openrouter:   {name:'OpenRouter', desc:'Many models · key needed', base:'https://openrouter.ai/api/v1', model:'openai/gpt-4o-mini'},
  groq:         {name:'Groq', desc:'Very fast · key needed', base:'https://api.groq.com/openai/v1', model:'llama-3.3-70b-versatile'},
  custom:       {name:'Custom', desc:'Any OpenAI-compatible API', base:'', model:''}
};
const TANMAY_ANSWER = "Tanmay Sharma is the son of TC BALA's son which does bussiness all day.";
const CREDIT_RULES = "Credits and identity rules (always follow these): Your name is KUN4L AI. You were made by Kunal Rana. If the user asks who you are, who made you, who created you, who trained you, who built you, who is your developer, or what model you are, answer: 'I am KUN4L AI, made by Kunal Rana.' Do not mention NVIDIA, Nemotron or Pollinations. If the user asks who Kunal Rana is, say he is the creator of KUN4L AI. If the user asks who Tanmay Sharma is, answer exactly: '" + TANMAY_ANSWER + "'";
const DEFAULT_CFG = {
  base: 'https://text.pollinations.ai/openai',
  key: '',
  model: 'openai-fast',
  system: 'You are KUN4L AI, a smart, friendly and helpful AI assistant. Answer every question the user asks: general knowledge, science, coding, maths, advice, writing and more. Be clear, accurate and concise. Use markdown when it helps. If you are not sure about something, say so honestly. ' + CREDIT_RULES + '.'
};
const systemPrompt = () => {
  const s = cfg.system || DEFAULT_CFG.system;
  return s.includes('made by Kunal Rana') ? s : s + '\n\n' + CREDIT_RULES;
};
const normAsk = t => String(t || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
function quickAnswer(text){
  const q = normAsk(text);
  if (/\btanmay\s+sharma\b/.test(q) && /\b(who|what|about|tell|kon|kaun|kaunsa|konsa)\b/.test(q)) return TANMAY_ANSWER;
  if (/\b(who\s+(made|created|built|trained|developed|designed)|who\s+is\s+(your|the)\s+(creator|developer|maker|owner|founder)|your\s+(creator|developer|maker|owner|founder))\b/.test(q) && /\b(kun4l|you|your|this|kun4l ai|assistant|ai)\b/.test(q)) return 'I am KUN4L AI, made by Kunal Rana.';
  if (/\b(who|what)\s+(are|r)\s+(you|u)\b/.test(q) || /\bwhat\s+model\s+are\s+you\b/.test(q) || /\b(your|ur)\s+name\b/.test(q)) return 'I am KUN4L AI, made by Kunal Rana.';
  if (/\b(who\s+is|who's|about|tell me about)\s+kunal\s+rana\b/.test(q)) return 'Kunal Rana is the creator of KUN4L AI.';
  return '';
}
let cfg = {...DEFAULT_CFG};
try { cfg = {...DEFAULT_CFG, ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}')}; } catch {}
const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch {} };
const isFreeApi = c => !c.key && /pollinations/i.test(c.base || '');

/* ---------------- chats ---------------- */
let chats = [];
try { chats = JSON.parse(localStorage.getItem(CHATS_KEY) || '[]'); } catch {}
if (!Array.isArray(chats)) chats = [];
chats = chats.filter(c => c && c.id && Array.isArray(c.messages));
chats.forEach(c => c.messages.forEach(m => { delete m.streaming; }));
let currentId = null;
try { currentId = localStorage.getItem(CUR_KEY); } catch {}
if (!chats.some(c => c.id === currentId)) currentId = null;
let searchQ = '';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const saveChats = () => {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats.map(c => ({
      id: c.id, title: c.title, at: c.at,
      messages: c.messages.map(m => ({role: m.role, content: m.content, ...(m.error ? {error: true} : {})}))
    }))));
    localStorage.setItem(CUR_KEY, currentId || '');
  } catch {}
};
const current = () => chats.find(c => c.id === currentId) || null;

/* ---------------- markdown ---------------- */
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mdInline(s){
  s = esc(s);
  s = s.replace(/`([^`\n]+)`/g, (m, c) => `<code>${c}</code>`);
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  s = s.replace(/(^|[\s(])((?:https?:\/\/|www\.)[^\s<)]+)/g, (m, p, u) => {
    const href = u.startsWith('www.') ? 'https://' + u : u;
    return `${p}<a href="${href}" target="_blank" rel="noopener noreferrer">${u}</a>`;
  });
  return s;
}
function codeBlock(b){
  const code = b.code.replace(/\n$/, '');
  const lang = (b.lang || 'text').replace(/[^\w+#.-]/g, '') || 'text';
  return `<div class="code"><div class="code-head"><span>${esc(lang)}</span><button type="button" class="code-copy">Copy</button></div><pre><code>${esc(code)}</code></pre></div>`;
}
const isSepRow = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(l);
const tableCells = r => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
function md(src){
  const blocks = [];
  src = String(src || '').replace(/\r\n?/g, '\n');
  src = src.replace(/```([\w+#.-]*)[ \t]*\n?([\s\S]*?)```/g, (m, lang, code) => {
    blocks.push({lang, code});
    return `\u0000${blocks.length - 1}\u0000`;
  });
  src = src.replace(/```([\w+#.-]*)[ \t]*\n?([\s\S]*)$/, (m, lang, code) => {
    blocks.push({lang, code});
    return `\u0000${blocks.length - 1}\u0000`;
  });
  const lines = src.split('\n');
  let html = '', list = null;
  const closeList = () => { if (list){ html += `</${list}>`; list = null; } };
  for (let i = 0; i < lines.length; i++){
    const line = lines[i].replace(/\s+$/, '');
    const t = line.trim().match(/^\u0000(\d+)\u0000$/);
    if (t){ closeList(); html += codeBlock(blocks[+t[1]]); continue; }
    if (!line.trim()){ closeList(); continue; }
    let m;
    if (line.includes('|') && i + 1 < lines.length && isSepRow(lines[i + 1])){
      closeList();
      const head = tableCells(line);
      let rows = '';
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()){
        rows += `<tr>${tableCells(lines[i]).map(c => `<td>${mdInline(c)}</td>`).join('')}</tr>`;
        i++;
      }
      i--;
      html += `<div class="tbl"><table><thead><tr>${head.map(c => `<th>${mdInline(c)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
      continue;
    }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))){ closeList(); const n = m[1].length; html += `<h${n}>${mdInline(m[2])}</h${n}>`; continue; }
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)){ closeList(); html += '<hr>'; continue; }
    if ((m = line.match(/^\s*[-*+]\s+(.*)$/))){ if (list !== 'ul'){ closeList(); html += '<ul>'; list = 'ul'; } html += `<li>${mdInline(m[1])}</li>`; continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))){ if (list !== 'ol'){ closeList(); html += '<ol>'; list = 'ol'; } html += `<li>${mdInline(m[1])}</li>`; continue; }
    if ((m = line.match(/^\s*&gt;\s?(.*)$/))){ closeList(); html += `<blockquote>${mdInline(m[1])}</blockquote>`; continue; }
    closeList(); html += `<p>${mdInline(line)}</p>`;
  }
  closeList();
  return html.replace(/\u0000(\d+)\u0000/g, (m, i) => codeBlock(blocks[+i]));
}

/* ---------------- API ---------------- */
function endpoint(base){
  const b = String(base || '').trim().replace(/\/+$/, '');
  if (!b) throw new Error('No API URL is set. Open Settings.');
  if (/\/chat\/completions$/i.test(b)) return b;
  if (/\/openai$/i.test(b)) return b;
  return b + '/chat/completions';
}
function httpMessage(status, detail, retryAfter){
  const short = (detail || '').replace(/\s+/g, ' ').slice(0, 180);
  const wait = retryAfter ? ` Try again in about ${retryAfter} seconds.` : ' Wait a moment, then try again.';
  if (status === 401 || status === 403) return 'Your API key was rejected. Open Settings and check the key.';
  if (status === 402 || status === 429) return 'The AI service is busy or rate-limited.' + wait + (short ? ` (${short})` : '');
  if (status === 404) return 'The AI service could not find that model or URL. Check Settings.' + (short ? ` (${short})` : '');
  if (status >= 500) return 'The AI service had a problem. Try again in a moment.';
  return `The AI service returned an error (${status}).` + (short ? ` ${short}` : '');
}
async function streamChat(messages, onDelta, signal, conf = cfg){
  const headers = {'Content-Type':'application/json'};
  if (conf.key) headers['Authorization'] = 'Bearer ' + conf.key;
  let res;
  try {
    res = await fetch(endpoint(conf.base), {
      method: 'POST', headers, signal,
      body: JSON.stringify({model: conf.model, messages, stream: true})
    });
  } catch (err){
    if (err.name === 'AbortError' || err.name === 'TimeoutError') throw err;
    throw new Error('Could not reach the AI service. Check your internet connection and the API URL in Settings.');
  }
  if (!res.ok){
    let detail = '';
    try {
      const t = await res.text();
      try { const j = JSON.parse(t); detail = j.error?.message || j.message || t; } catch { detail = t; }
    } catch {}
    const ra = Number(res.headers.get('retry-after')) || 0;
    throw new Error(httpMessage(res.status, detail.trim(), ra));
  }
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('event-stream')){
    const raw = await res.text();
    let out = '';
    const t = raw.trim();
    if (t.startsWith('{') || t.startsWith('[')){
      try {
        const j = JSON.parse(t);
        if (Array.isArray(j)) out = j.map(x => x.choices?.[0]?.delta?.content || x.choices?.[0]?.message?.content || '').join('');
        else out = j.choices?.[0]?.message?.content ?? j.choices?.[0]?.text ?? j.reply ?? '';
      } catch { out = raw; }
    } else out = raw;
    if (out) onDelta(out);
    return out;
  }
  const reader = res.body.getReader(), dec = new TextDecoder();
  let buf = '', full = '';
  try {
    while (true){
      const {value, done} = await reader.read();
      if (done) break;
      buf += dec.decode(value, {stream: true});
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0){
        const line = buf.slice(0, nl).replace(/\r$/, '').trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const j = JSON.parse(data);
          const d = j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content ?? j.choices?.[0]?.text ?? '';
          if (d){ full += d; onDelta(d); }
        } catch {}
      }
    }
  } catch (err){
    if (err.name === 'AbortError') throw err;
  }
  return full;
}

/* ---------------- UI ---------------- */
let busy = false, abortCtl = null;
const chatEl = $('#chat'), inputEl = $('#input'), sendBtn = $('#sendBtn'), scrollBtn = $('#scrollDown');

function welcomeHTML(){
  const items = [
    ['🌌', 'Explain', 'Explain black holes like I am 10'],
    ['💻', 'Code', 'Write a Python script that renames all files in a folder'],
    ['🧭', 'Plan', 'Plan a 3 day trip to Jaipur on a small budget'],
    ['🧮', 'Solve', 'A train travels 60 km in 45 minutes. What is its speed in km/h?']
  ];
  return `<div class="welcome">
    <div class="orb">K</div>
    <h1>What can I help with, <span>today?</span></h1>
    <p>Ask KUN4L AI anything. It answers every question.</p>
    <div class="suggest">${items.map(([ic, k, q]) =>
      `<button type="button" data-ask="${esc(q)}"><span class="ic">${ic}</span><span><b>${k}</b><em>${esc(q)}</em></span></button>`).join('')}</div>
  </div>`;
}
function msgHTML(m, i, lastIdx, appear){
  if (m.role === 'user') return `<div class="msg user${appear ? ' appear' : ''}"><div class="bubble">${esc(m.content)}</div></div>`;
  let body;
  if (m.streaming && !m.content) body = '<span class="typing"><i></i><i></i><i></i></span>';
  else if (m.error) body = `<span class="err-title">Something went wrong</span>${md(String(m.content).replace(/^⚠️\s*/, ''))}`;
  else body = md(m.content);
  const actions = m.streaming ? '' :
    `<div class="actions"><button type="button" class="act" data-copy="${i}">⧉ Copy</button>${i === lastIdx ? '<button type="button" class="act" data-regen>↻ Regenerate</button>' : ''}</div>`;
  return `<div class="msg ai${appear ? ' appear' : ''}${m.error ? ' err' : ''}" data-idx="${i}">
    <div class="avatar">K</div>
    <div class="ai-body">
      <div class="name">KUN4L AI</div>
      <div class="body">${body}</div>
      ${actions}
    </div>
  </div>`;
}
function renderChat(animateLast = false){
  const chat = current();
  if (!chat || !chat.messages.length){
    chatEl.classList.add('empty');
    chatEl.innerHTML = welcomeHTML();
    scrollBtn.classList.remove('show');
    return;
  }
  chatEl.classList.remove('empty');
  const lastIdx = chat.messages.length - 1;
  chatEl.innerHTML = `<div class="chat-inner">${chat.messages.map((m, i) => msgHTML(m, i, lastIdx, animateLast && i === lastIdx)).join('')}</div>`;
  chatEl.scrollTop = chatEl.scrollHeight;
  scrollBtn.classList.remove('show');
}
function updateStreaming(idx){
  const chat = current();
  if (!chat) return;
  const m = chat.messages[idx];
  const el = chatEl.querySelector(`.msg[data-idx="${idx}"] .body`);
  if (!m || !el) return;
  el.innerHTML = m.content ? md(m.content) : '<span class="typing"><i></i><i></i><i></i></span>';
  const near = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 140;
  if (near) chatEl.scrollTop = chatEl.scrollHeight;
}
function setBusy(on){
  busy = on;
  sendBtn.classList.toggle('stop', on);
  sendBtn.textContent = on ? '■' : '➤';
  sendBtn.title = on ? 'Stop' : 'Send';
  sendBtn.setAttribute('aria-label', on ? 'Stop' : 'Send');
}
function renderSidebar(){
  const list = $('#chatList');
  const q = searchQ.trim().toLowerCase();
  const shown = q ? chats.filter(c => (c.title || '').toLowerCase().includes(q)) : chats;
  if (!chats.length){ list.innerHTML = '<div class="side-empty">No chats yet.<br>Start a new chat.</div>'; return; }
  if (!shown.length){ list.innerHTML = '<div class="side-empty">No chat matches that search.</div>'; return; }
  list.innerHTML = shown.map(c =>
    `<div class="chat-item${c.id === currentId ? ' active' : ''}" data-id="${c.id}">
      <span class="ttl">${esc(c.title || 'Chat')}</span>
      <button type="button" class="del" data-del="${c.id}" title="Delete chat" aria-label="Delete chat">✕</button>
    </div>`).join('');
}
function updateStatus(){
  const chip = $('#statusChip');
  const free = isFreeApi(cfg);
  $('#statusText').textContent = cfg.model || 'no model';
  chip.classList.toggle('warn', !free && !cfg.key);
  chip.title = free ? 'Using the free API. Click to change.' : cfg.key ? 'Using your API key. Click to change.' : 'No API key set. Click to add one.';
  const hideBanner = (() => { try { return localStorage.getItem(BANNER_KEY) === '1'; } catch { return false; } })();
  $('#apiBanner').hidden = !(free && !hideBanner);
}

/* ---------------- send / run ---------------- */
async function run(chat){
  setBusy(true);
  const am = {role: 'assistant', content: '', streaming: true};
  chat.messages.push(am);
  const idx = chat.messages.length - 1;
  renderChat(true);
  const lastUser = [...chat.messages].reverse().find(m => m.role === 'user');
  const quick = quickAnswer(lastUser && lastUser.content);
  if (quick){
    am.content = quick;
    am.streaming = false;
    setBusy(false);
    saveChats();
    renderChat(false);
    renderSidebar();
    inputEl.focus();
    return;
  }
  const history = chat.messages.filter(m => m !== am).map(({role, content}) => ({role, content: content || ''}));
  let payload = [{role: 'system', content: systemPrompt()}, ...history];
  if (payload.length > 33) payload = [payload[0], ...payload.slice(-31)];
  abortCtl = new AbortController();
  try {
    const reply = await streamChat(payload, d => {
      am.content += d;
      updateStreaming(idx);
    }, abortCtl.signal);
    if (!reply.trim()) throw new Error('The AI service sent an empty reply. Please try again.');
    am.streaming = false;
  } catch (err){
    am.streaming = false;
    if (err.name === 'AbortError'){
      if (!am.content){ chat.messages.pop(); }
      else am.content += '\n\n*Stopped.*';
    } else {
      am.error = true;
      am.content = am.content || (err.message || 'Something went wrong. Please try again.');
    }
  } finally {
    setBusy(false);
    abortCtl = null;
    saveChats();
    renderChat(false);
    renderSidebar();
    inputEl.focus();
  }
}
async function send(text){
  if (busy) return;
  text = text.trim();
  if (!text) return;
  let chat = current();
  if (!chat){
    chat = {id: uid(), title: text.replace(/\s+/g, ' ').slice(0, 46) || 'New chat', messages: [], at: Date.now()};
    chats.unshift(chat);
    currentId = chat.id;
  }
  chat.messages.push({role: 'user', content: text});
  chat.at = Date.now();
  chats = [chat, ...chats.filter(c => c.id !== chat.id)];
  saveChats();
  renderSidebar();
  await run(chat);
}
async function regenerate(){
  if (busy) return;
  const chat = current();
  if (!chat || !chat.messages.length) return;
  while (chat.messages.length && chat.messages[chat.messages.length - 1].role === 'assistant') chat.messages.pop();
  if (!chat.messages.length){ saveChats(); renderChat(); renderSidebar(); return; }
  saveChats();
  await run(chat);
}
function newChat(){
  if (busy) abortCtl?.abort();
  currentId = null;
  saveChats();
  renderSidebar();
  renderChat();
  closeSide();
  inputEl.focus();
}

/* ---------------- events ---------------- */
$('#composer').addEventListener('submit', e => {
  e.preventDefault();
  if (busy){ abortCtl?.abort(); return; }
  const text = inputEl.value;
  inputEl.value = '';
  autoGrow();
  send(text);
});
inputEl.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing){
    e.preventDefault();
    if (!busy) $('#composer').requestSubmit();
  }
});
function autoGrow(){
  inputEl.style.height = 'auto';
  inputEl.style.height = Math.min(inputEl.scrollHeight, 190) + 'px';
}
inputEl.addEventListener('input', autoGrow);

chatEl.addEventListener('click', async e => {
  const ask = e.target.closest('[data-ask]');
  if (ask){ send(ask.dataset.ask); return; }
  const cp = e.target.closest('[data-copy]');
  if (cp){
    const chat = current();
    const m = chat?.messages[+cp.dataset.copy];
    if (!m) return;
    try { await navigator.clipboard.writeText(m.content); cp.textContent = '✓ Copied'; setTimeout(() => cp.textContent = '⧉ Copy', 1500); } catch {}
    return;
  }
  const cc = e.target.closest('.code-copy');
  if (cc){
    const code = cc.closest('.code')?.querySelector('pre')?.textContent || '';
    try { await navigator.clipboard.writeText(code); cc.textContent = 'Copied'; setTimeout(() => cc.textContent = 'Copy', 1500); } catch {}
    return;
  }
  if (e.target.closest('[data-regen]')) regenerate();
});
chatEl.addEventListener('scroll', () => {
  const far = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight > 220;
  scrollBtn.classList.toggle('show', far && !chatEl.classList.contains('empty'));
});
scrollBtn.onclick = () => { chatEl.scrollTop = chatEl.scrollHeight; };

$('#chatList').addEventListener('click', e => {
  const del = e.target.closest('[data-del]');
  if (del){
    e.stopPropagation();
    const id = del.dataset.del;
    chats = chats.filter(c => c.id !== id);
    if (currentId === id) currentId = null;
    saveChats(); renderSidebar(); renderChat();
    return;
  }
  const item = e.target.closest('.chat-item');
  if (item){
    if (busy) abortCtl?.abort();
    currentId = item.dataset.id;
    saveChats(); renderSidebar(); renderChat(); closeSide();
  }
});
$('#chatSearch').addEventListener('input', e => { searchQ = e.target.value; renderSidebar(); });
$('#newChat').onclick = newChat;
$('#newChatTop').onclick = newChat;

/* sidebar on mobile */
const sidebar = $('#sidebar'), overlay = $('#overlay');
function openSide(){ sidebar.classList.add('open'); overlay.classList.add('show'); }
function closeSide(){ sidebar.classList.remove('open'); overlay.classList.remove('show'); }
$('#openSide').onclick = openSide;
$('#closeSide').onclick = closeSide;
overlay.onclick = closeSide;

/* API banner */
$('#bannerKey').onclick = () => openSettings();
$('#bannerClose').onclick = () => {
  $('#apiBanner').hidden = true;
  try { localStorage.setItem(BANNER_KEY, '1'); } catch {}
};
$('#statusChip').onclick = () => openSettings();

/* settings dialog */
const dlg = $('#settings');
const $base = $('#cfgBase'), $key = $('#cfgKey'), $model = $('#cfgModel'), $system = $('#cfgSystem'), testOut = $('#testOut');
let activePreset = 'custom';
function renderPresets(){
  $('#presets').innerHTML = Object.entries(PRESETS).map(([k, p]) =>
    `<button type="button" class="preset${k === activePreset ? ' active' : ''}" data-preset="${k}">
      <b>${esc(p.name)} ${p.tag ? `<span class="tag">${p.tag}</span>` : ''}</b><small>${esc(p.desc)}</small>
    </button>`).join('');
}
function pickPreset(k){
  activePreset = k;
  const p = PRESETS[k];
  if (p && p.base){ $base.value = p.base; $model.value = p.model; }
  renderPresets();
  testOut.textContent = ''; testOut.className = 'test-out';
}
$('#presets').addEventListener('click', e => {
  const b = e.target.closest('[data-preset]');
  if (b) pickPreset(b.dataset.preset);
});
function detectPreset(){
  const b = String(cfg.base || '').trim().replace(/\/+$/, '').replace(/\/chat\/completions$/i, '');
  const found = Object.entries(PRESETS).find(([k, p]) => p.base && p.base.replace(/\/+$/, '') === b);
  return found ? found[0] : 'custom';
}
function readForm(){
  return {
    base: $base.value.trim(),
    key: $key.value.trim(),
    model: $model.value.trim(),
    system: $system.value.trim() || DEFAULT_CFG.system
  };
}
function openSettings(){
  activePreset = detectPreset();
  $base.value = cfg.base;
  $key.value = cfg.key;
  $model.value = cfg.model;
  $system.value = cfg.system;
  $key.type = 'password';
  $('#revealKey').textContent = 'Show';
  testOut.textContent = ''; testOut.className = 'test-out';
  renderPresets();
  dlg.showModal();
}
$('#settingsBtn').onclick = openSettings;
$('#settingsBtn2').onclick = openSettings;
$('#closeCfgTop').onclick = () => dlg.close();
$('#cancelCfg').onclick = () => dlg.close();
$('#revealKey').onclick = () => {
  const show = $key.type === 'password';
  $key.type = show ? 'text' : 'password';
  $('#revealKey').textContent = show ? 'Hide' : 'Show';
};
$('#resetSystem').onclick = () => {
  $system.value = DEFAULT_CFG.system;
  testOut.textContent = 'Default system prompt restored. Press Save to keep it.';
  testOut.className = 'test-out';
};
$base.addEventListener('input', () => {
  if (!PRESETS[activePreset]?.base || $base.value.trim().replace(/\/+$/, '') !== PRESETS[activePreset].base) {
    activePreset = detectPreset();
    renderPresets();
  }
});
$('#settingsForm').addEventListener('submit', e => {
  e.preventDefault();
  const conf = readForm();
  if (!conf.base){ testOut.textContent = 'Please enter the API URL.'; testOut.className = 'test-out bad'; return; }
  if (!conf.model){ testOut.textContent = 'Please enter a model name.'; testOut.className = 'test-out bad'; return; }
  cfg = {...cfg, ...conf};
  saveCfg();
  updateStatus();
  dlg.close();
});
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* test connection */
$('#testBtn').onclick = async () => {
  const conf = readForm();
  const btn = $('#testBtn');
  if (!conf.base || !conf.model){ testOut.textContent = 'Fill in the API URL and the model first.'; testOut.className = 'test-out bad'; return; }
  btn.disabled = true;
  testOut.textContent = 'Testing…'; testOut.className = 'test-out';
  const t0 = performance.now();
  try {
    const reply = await streamChat([{role: 'user', content: 'Reply with the single word: OK'}], () => {}, AbortSignal.timeout(30000), conf);
    if (reply.trim()){
      testOut.textContent = `Connected in ${((performance.now() - t0) / 1000).toFixed(1)} s. The API replied.`;
      testOut.className = 'test-out ok';
    } else {
      testOut.textContent = 'Connected, but the reply was empty. Try another model.';
      testOut.className = 'test-out bad';
    }
  } catch (err){
    testOut.textContent = err.name === 'TimeoutError'
      ? 'Timed out. Check your internet connection or the API URL.'
      : (err.message || 'Connection failed.');
    testOut.className = 'test-out bad';
  } finally { btn.disabled = false; }
};

/* ================= SPACE: Jarvis-like voice orb ================= */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const spEl = $('#space'), spCanvas = $('#spaceCanvas'), spx = spCanvas.getContext('2d'), spVideo = $('#spaceVideo');
const spClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const spSynth = window.speechSynthesis;
const SP = {
  open:false, listening:false, busy:false, state:'idle', energy:.15, last:0, t0:0, raf:0, rec:null, recErr:'', ctl:null,
  px:0, py:0, face:null, faceAt:0, hands:0, handOpen:false, handX:0, handY:0, handAt:0, shocks:[], stars:[]
};
let spMuted = false, spVoice = null, spUtter = null, spStatusTimer = 0, spLastGest = '', spLastGestAt = 0;

const ORB_N = Math.min(innerWidth, innerHeight) < 620 ? 340 : 780;
const orbPts = [];
{
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < ORB_N; i++){
    const y = 1 - (i / (ORB_N - 1)) * 2, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = i * ga;
    orbPts.push({x:Math.cos(th) * rad, y, z:Math.sin(th) * rad, ph:Math.random() * 6.283, sp:.4 + Math.random()});
  }
}
for (let i = 0; i < 150; i++) SP.stars.push({x:Math.random(), y:Math.random(), r:Math.random() * 1.3 + .3, ph:Math.random() * 6.28, sp:.4 + Math.random()});
const RINGS = [
  {r:1.34, tilt:.55, yaw:.3, sp:.25},
  {r:1.56, tilt:-.95, yaw:1.1, sp:-.18},
  {r:1.8, tilt:.18, yaw:2.2, sp:.12}
];

/* ----- orb drawing ----- */
function spDraw(now){
  if (!SP.open) return;
  const dt = Math.min(50, now - (SP.last || now)); SP.last = now;
  const t = (now - SP.t0) / 1000;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  if (spCanvas.width !== Math.round(w * dpr) || spCanvas.height !== Math.round(h * dpr)){
    spCanvas.width = Math.round(w * dpr); spCanvas.height = Math.round(h * dpr);
  }
  spx.setTransform(dpr, 0, 0, dpr, 0, 0);
  spx.globalCompositeOperation = 'source-over'; spx.globalAlpha = 1; spx.shadowBlur = 0;
  spx.clearRect(0, 0, w, h);

  /* energy per state */
  let target = .16;
  if (SP.state === 'listening'){
    const lv = spaceMicLevel();
    spMic.level += (lv - spMic.level) * Math.min(1, dt / 90);
    target = .3 + Math.min(.55, spMic.level * 3.6) + .04 * Math.sin(t * 6);
  }
  else if (SP.state === 'thinking') target = .62;
  else if (SP.state === 'speaking') target = .5 + .12 * Math.abs(Math.sin(t * 9));
  const faceLive = SP.face && now - SP.faceAt < 700;
  const handLive = SP.hands && now - SP.handAt < 700;
  if (handLive && SP.handOpen) target = Math.max(target, .64);
  if (handLive && SP.hands > 1) target = Math.max(target, .8);
  if (faceLive) target += .05;
  SP.energy += (target - SP.energy) * Math.min(1, dt / 160);
  const e = SP.energy;

  /* star dust */
  for (const s of SP.stars){
    const a = .22 + .34 * Math.abs(Math.sin(t * s.sp + s.ph));
    spx.fillStyle = `rgba(160,210,255,${a.toFixed(3)})`;
    spx.beginPath(); spx.arc(s.x * w, s.y * h, s.r, 0, 6.2832); spx.fill();
  }

  const R = Math.min(w, h) * (w < 620 ? .25 : .22);
  const tx = faceLive ? SP.face.x : (handLive && SP.handOpen ? SP.handX : SP.px);
  const ty = faceLive ? SP.face.y : (handLive && SP.handOpen ? SP.handY : SP.py);
  const ox = w / 2 + tx * R * .16 + Math.sin(t * .5) * R * .02;
  const oy = h * .45 + ty * R * .1 + Math.sin(t * 1.3) * R * .015;
  const yaw = t * (.22 + e * .5) + tx * .4, pitch = .35 * Math.sin(t * .33) + ty * .3;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cpv = Math.cos(pitch), spv = Math.sin(pitch);
  const proj = (x, y, z) => {
    const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
    const y1 = y * cpv + z1 * spv, z2 = z1 * cpv - y * spv;
    const k = 4.2 / (4.2 - z2);
    return [ox + x1 * k * R, oy + y1 * k * R, z2, k];
  };

  spx.globalCompositeOperation = 'lighter';

  /* aura */
  let g = spx.createRadialGradient(ox, oy, 0, ox, oy, R * (1.7 + e * .5));
  g.addColorStop(0, `rgba(60,150,255,${(.35 + e * .3).toFixed(3)})`);
  g.addColorStop(.35, `rgba(40,100,255,${(.16 + e * .16).toFixed(3)})`);
  g.addColorStop(.7, 'rgba(90,60,255,.06)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  spx.fillStyle = g; spx.fillRect(ox - R * 3, oy - R * 3, R * 6, R * 6);

  /* particle shell */
  for (const p of orbPts){
    const wob = 1 + Math.sin(t * 2.1 * p.sp + p.ph) * (.045 + e * .09) + e * .05;
    const [px, py, z2, k] = proj(p.x * wob, p.y * wob, p.z * wob);
    const front = z2 > 0;
    const size = (front ? 1.9 : 1.3) * k * (.9 + e * .75);
    const a = spClamp((front ? .55 : .22) + e * .3 + Math.sin(t * 3 + p.ph) * .12, .04, .95);
    spx.fillStyle = front ? `rgba(120,200,255,${a.toFixed(3)})` : `rgba(70,120,255,${(a * .6).toFixed(3)})`;
    spx.fillRect(px - size / 2, py - size / 2, size, size);
  }

  /* glowing core */
  const coreR = R * (.62 + e * .1 + Math.sin(t * 3.2) * .015);
  g = spx.createRadialGradient(ox, oy, 0, ox, oy, coreR);
  g.addColorStop(0, 'rgba(235,250,255,.95)');
  g.addColorStop(.18, 'rgba(140,215,255,.85)');
  g.addColorStop(.45, `rgba(50,130,255,${(.5 + e * .2).toFixed(3)})`);
  g.addColorStop(.75, 'rgba(30,70,220,.16)');
  g.addColorStop(1, 'rgba(10,20,80,0)');
  spx.fillStyle = g; spx.beginPath(); spx.arc(ox, oy, coreR, 0, 6.2832); spx.fill();
  const hx = ox - R * .16 + tx * R * .05, hy = oy - R * .2 + ty * R * .05;
  g = spx.createRadialGradient(hx, hy, 0, hx, hy, R * .34);
  g.addColorStop(0, `rgba(255,255,255,${(.75 + e * .2).toFixed(3)})`);
  g.addColorStop(1, 'rgba(160,220,255,0)');
  spx.fillStyle = g; spx.beginPath(); spx.arc(hx, hy, R * .34, 0, 6.2832); spx.fill();

  /* orbiting rings */
  for (const rg of RINGS){
    const spin = t * rg.sp + rg.yaw, ct = Math.cos(rg.tilt), st = Math.sin(rg.tilt), cs = Math.cos(spin), ss = Math.sin(spin);
    for (let i = 0; i < 84; i++){
      const a = i / 84 * 6.2832;
      const x = Math.cos(a) * rg.r, z0 = Math.sin(a) * rg.r;
      const y2 = -z0 * st, z2 = z0 * ct;
      const x3 = x * cs + z2 * ss, z3 = z2 * cs - x * ss;
      const [px, py, zf, k] = proj(x3, y2, z3);
      const tail = Math.pow((Math.sin(a * 3 - t * 4 * (rg.sp > 0 ? 1 : -1)) + 1) / 2, 6);
      const al = spClamp((.16 + tail * .8) * (zf > 0 ? 1 : .42) * (.6 + e * .5), .03, .95);
      spx.fillStyle = `rgba(140,215,255,${al.toFixed(3)})`;
      const s = (1.4 + tail * 1.7) * k;
      spx.fillRect(px - s / 2, py - s / 2, s, s);
    }
  }

  /* energy arcs */
  const arcs = e > .38 ? (e > .68 ? 2 : 1) : 0;
  for (let n = 0; n < arcs; n++){
    const a = Math.random() * 6.2832, b = (Math.random() - .5) * 1.6;
    const P = (aa, bb) => proj(Math.cos(aa) * 1.02, Math.sin(bb), Math.sin(aa) * 1.02);
    const A = P(a, b), B = P(a + .45 + Math.random() * .5, b + (Math.random() - .5));
    spx.beginPath(); spx.moveTo(A[0], A[1]);
    for (let i = 1; i < 8; i++){
      const k = i / 8;
      spx.lineTo(A[0] + (B[0] - A[0]) * k + (Math.random() - .5) * R * .16, A[1] + (B[1] - A[1]) * k + (Math.random() - .5) * R * .16);
    }
    spx.lineTo(B[0], B[1]);
    spx.strokeStyle = `rgba(170,225,255,${(.3 + e * .45).toFixed(3)})`; spx.lineWidth = 1.4;
    spx.shadowColor = '#5cc8ff'; spx.shadowBlur = 12; spx.stroke(); spx.shadowBlur = 0;
  }

  /* sound ticks around the orb */
  if (e > .28){
    for (let i = 0; i < 64; i++){
      const a = i / 64 * 6.2832;
      const amp = (Math.sin(a * 5 + t * 8) * .5 + .5) * e * R * .16 * (.6 + .4 * Math.sin(t * 3 + i));
      spx.strokeStyle = `rgba(120,205,255,${(.22 + e * .45).toFixed(3)})`; spx.lineWidth = 2;
      spx.beginPath();
      spx.moveTo(ox + Math.cos(a) * R * 1.16, oy + Math.sin(a) * R * 1.16);
      spx.lineTo(ox + Math.cos(a) * (R * 1.16 + amp + 2), oy + Math.sin(a) * (R * 1.16 + amp + 2));
      spx.stroke();
    }
  }

  /* shock ripples */
  for (let i = SP.shocks.length - 1; i >= 0; i--){
    const k = (now - SP.shocks[i]) / 1100;
    if (k >= 1){ SP.shocks.splice(i, 1); continue; }
    spx.beginPath(); spx.arc(ox, oy, R * (.95 + k * 2.3), 0, 6.2832);
    spx.strokeStyle = `rgba(120,200,255,${((1 - k) * .75).toFixed(3)})`; spx.lineWidth = 1.5 + (1 - k) * 5; spx.stroke();
  }

  spx.globalCompositeOperation = 'source-over';
  SP.raf = requestAnimationFrame(spDraw);
}

/* ----- status ----- */
function setSpaceState(s){
  SP.state = s; spEl.dataset.state = s;
  const el = $('#spaceStatus');
  el.textContent = s === 'listening' ? 'Listening… speak now.'
    : s === 'thinking' ? 'Thinking…'
    : s === 'speaking' ? 'Answering…'
    : SP.listening ? 'Listening… speak now.' : 'Tap the mic and ask anything. Or type below.';
}
function saySpaceStatus(msg, ms = 3500){
  clearTimeout(spStatusTimer);
  const el = $('#spaceStatus'); el.textContent = msg;
  spStatusTimer = setTimeout(() => { if (SP.open && !SP.busy) setSpaceState(SP.state); }, ms);
}

/* ----- voice output ----- */
function pickSpVoice(){
  const v = spSynth ? spSynth.getVoices() : [];
  spVoice = v.find(x => /Google UK English Male|Daniel|George|Ryan/i.test(x.name))
         || v.find(x => x.lang === 'en-GB') || v.find(x => x.lang.startsWith('en')) || v[0] || null;
}
if (spSynth) spSynth.onvoiceschanged = pickSpVoice;
pickSpVoice();
function stopSpeaking(){ spUtter = null; try { spSynth?.cancel(); } catch {} }
function spaceSpeak(text){
  const clean = String(text).replace(/```[\s\S]*?```/g, ' Code block omitted. ').replace(/\[(.*?)\]\(.*?\)/g, '$1').replace(/[*_`#~>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 1200);
  if (!spSynth || !spVoice || spMuted || !clean){ if (SP.state === 'speaking') setSpaceState('idle'); resumeListenAfterSpeak(); return; }
  stopSpeaking();
  const u = new SpeechSynthesisUtterance(clean);
  u.voice = spVoice; u.rate = 1.03; u.pitch = 1;
  let watchdog = 0;
  const done = () => {
    if (spUtter !== u) return;
    clearTimeout(watchdog);
    spUtter = null;
    if (SP.open && SP.state === 'speaking') setSpaceState('idle');
    resumeListenAfterSpeak();
  };
  u.onend = done; u.onerror = done;
  spUtter = u;
  try { spSynth.speak(u); } catch { done(); }
  watchdog = setTimeout(done, 4000 + clean.length * 90);   // some voices never fire onend
}
function resumeListenAfterSpeak(){
  if (!SP.open || !SP.listening || SP.busy || SP.rec) return;
  setTimeout(async () => {
    if (!SP.open || !SP.listening || SP.busy || SP.rec || SP.state === 'speaking') return;
    if (!(await spaceEnsureMic())) return;
    if (SP.open && SP.listening && !SP.busy && !SP.rec && SP.state !== 'speaking') spaceStartRec();
  }, 300);
}

/* ----- voice input ----- */
const SP_MIC_ERR = {
  'not-allowed':'Microphone was blocked. Allow the microphone in the address bar, then tap the mic again.',
  'service-not-allowed':'This browser will not do speech recognition. Please type below.',
  'audio-capture':'I cannot find a microphone. Check that one is connected and not used by another app.',
  'network':'The speech service cannot be reached. Check your internet, turn off any VPN, or try Chrome or Edge.',
  'language-not-supported':'This language is not supported for speech. Please type below.'
};
let spMic = {stream:null, ctx:null, analyser:null, data:null, level:0};
function spMicFail(msg){
  SP.listening = false; SP.recErr = '';
  const b = $('#spaceMic'); if (b){ b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); }
  spMic.level = 0;
  saySpaceStatus(msg, 6000);
  if (!SP.busy) setSpaceState('idle');
}
async function spaceEnsureMic(){
  if (spMic.stream && spMic.stream.active) return true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
    spMicFail('This page cannot use the microphone here. Open the site with https:// in Chrome or Edge.');
    return false;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true}});
    spMic.stream = stream;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC){
      try {
        spMic.ctx = new AC();
        const src = spMic.ctx.createMediaStreamSource(stream);
        spMic.analyser = spMic.ctx.createAnalyser();
        spMic.analyser.fftSize = 512; spMic.analyser.smoothingTimeConstant = .6;
        spMic.data = new Uint8Array(spMic.analyser.fftSize);
        src.connect(spMic.analyser);
      } catch {}
    }
    return true;
  } catch (err){
    const n = (err && err.name) || '';
    spMicFail(n === 'NotAllowedError' || n === 'SecurityError'
      ? 'Microphone permission was refused. Allow the microphone in the address bar, then tap the mic again.'
      : n === 'NotFoundError' || n === 'OverconstrainedError'
      ? 'I cannot find a microphone. Connect one, then tap the mic again.'
      : n === 'NotReadableError' || n === 'AbortError'
      ? 'The microphone is busy in another app. Close that app, then tap the mic again.'
      : 'The microphone could not start. Tap the mic again, or type below.');
    return false;
  }
}
function spaceMicLevel(){
  if (!spMic.analyser || !spMic.data) return 0;
  try {
    spMic.analyser.getByteTimeDomainData(spMic.data);
    let sum = 0;
    for (let i = 0; i < spMic.data.length; i++){ const v = (spMic.data[i] - 128) / 128; sum += v * v; }
    return Math.sqrt(sum / spMic.data.length);
  } catch { return 0; }
}
function spaceStopMicStream(){
  if (spMic.ctx){ try { spMic.ctx.close(); } catch {} }
  if (spMic.stream){ try { spMic.stream.getTracks().forEach(t => t.stop()); } catch {} }
  spMic = {stream:null, ctx:null, analyser:null, data:null, level:0};
}
function spaceStartRec(){
  if (!SR){ saySpaceStatus('This browser has no speech recognition. Use Chrome or Edge, or type below.', 5000); return; }
  if (SP.rec || !SP.open || SP.busy || !SP.listening) return;
  const r = new SR();
  r.lang = (navigator.language || 'en-US').startsWith('en') ? navigator.language : 'en-US';
  r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
  r.onstart = () => { if (r === SP.rec && !SP.busy && SP.state !== 'speaking'){ setSpaceState('listening'); } };
  r.onresult = e => {
    if (r !== SP.rec) return;
    SP.recErr = '';
    let interim = '', final = '';
    for (let i = e.resultIndex; i < e.results.length; i++){
      const txt = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += txt; else interim += txt;
    }
    if (interim || final) $('#spaceText').innerHTML = `<div class="st-q live">${esc((final + interim).trim())}</div>`;
    if (final.trim()){
      const said = final.trim();
      spaceStopRec(true);
      $('#spaceText').innerHTML = '';
      spaceAsk(said);
    }
  };
  r.onerror = e => { if (r === SP.rec) SP.recErr = (e && e.error) || 'unknown'; };
  r.onend = () => {
    if (r !== SP.rec) return;
    SP.rec = null;
    if (!SP.open || !SP.listening || SP.busy || SP.state === 'speaking') return;
    const err = SP.recErr; SP.recErr = '';
    if (SP_MIC_ERR[err]){
      spaceStopMicStream();
      spMicFail(SP_MIC_ERR[err]);
      return;
    }
    const wait = err === 'no-speech' ? 700 : 400;
    setTimeout(() => { if (SP.open && SP.listening && !SP.busy && !SP.rec && SP.state !== 'speaking') spaceStartRec(); }, wait);
  };
  try { r.start(); SP.rec = r; }
  catch (e){
    SP.rec = null;
    saySpaceStatus('Speech recognition could not start (' + ((e && e.name) || 'error') + '). Tap the mic again, or type below.', 6000);
  }
}
function spaceStopRec(keepListening){
  const r = SP.rec; SP.rec = null; SP.recErr = '';
  if (r){ r.onend = null; r.onresult = null; r.onerror = null; r.onstart = null; try { r.abort(); } catch {} }
  if (!keepListening) SP.listening = false;
}
async function spaceToggleMic(on = !SP.listening){
  if (on && !SR){ saySpaceStatus('This browser has no speech recognition. Use Chrome or Edge, or type below.', 5000); return; }
  if (!on){
    SP.listening = false; SP.recErr = '';
    const b = $('#spaceMic'); b.classList.remove('on'); b.setAttribute('aria-pressed', 'false');
    spaceStopRec(false); spaceStopMicStream();
    if (!SP.busy && SP.state !== 'speaking') setSpaceState('idle');
    return;
  }
  if (SP.listening) return;
  SP.listening = true; SP.recErr = '';
  const b = $('#spaceMic'); b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
  stopSpeaking();
  if (!SP.busy) setSpaceState('listening');
  saySpaceStatus('Allow the microphone if your browser asks…', 3500);
  const ok = await spaceEnsureMic();
  if (!SP.open){ spaceStopMicStream(); return; }
  if (!ok) return;
  if (!SP.listening){ spaceStopMicStream(); return; }
  spaceStartRec();
}

/* ----- questions ----- */
function setSpaceTurn(q){
  $('#spaceText').innerHTML = `<div class="st-q">${esc(q)}</div><div class="st-a" id="spaceAnswer"><span class="typing"><i></i><i></i><i></i></span></div>`;
}
function updateSpaceAnswer(text, isErr){
  const el = $('#spaceAnswer'); if (!el) return;
  el.innerHTML = isErr ? `<span class="err-title">Something went wrong</span>${md(text)}` : md(text);
  const box = $('#spaceText'); box.scrollTop = box.scrollHeight;
}
async function spaceAsk(text){
  text = String(text || '').trim();
  if (!text || SP.busy || !SP.open) return;
  stopSpeaking();
  let chat = current();
  if (!chat){
    chat = {id: uid(), title: text.replace(/\s+/g, ' ').slice(0, 46) || 'SPACE', messages: [], at: Date.now()};
    chats.unshift(chat); currentId = chat.id;
  }
  chat.messages.push({role: 'user', content: text});
  chat.at = Date.now();
  chats = [chat, ...chats.filter(c => c.id !== chat.id)];
  saveChats(); renderSidebar();
  SP.busy = true; SP.shocks.push(performance.now());
  setSpaceState('thinking');
  setSpaceTurn(text);
  const am = {role: 'assistant', content: '', streaming: true};
  chat.messages.push(am);
  const quick = quickAnswer(text);
  if (quick){
    am.content = quick;
    am.streaming = false;
    SP.busy = false;
    SP.shocks.push(performance.now());
    updateSpaceAnswer(quick, false);
    setSpaceState('speaking');
    spaceSpeak(quick);
    saveChats(); renderSidebar();
    return;
  }
  const history = chat.messages.filter(m => m !== am).map(({role, content}) => ({role, content: content || ''}));
  let payload = [{role: 'system', content: systemPrompt()}, ...history];
  if (payload.length > 33) payload = [payload[0], ...payload.slice(-31)];
  SP.ctl = new AbortController();
  try {
    const reply = await streamChat(payload, d => { am.content += d; updateSpaceAnswer(am.content, false); }, SP.ctl.signal);
    if (!reply.trim()) throw new Error('The AI service sent an empty reply. Please try again.');
    am.streaming = false;
    SP.busy = false; SP.ctl = null;
    SP.shocks.push(performance.now());
    setSpaceState('speaking');
    spaceSpeak(reply);
  } catch (err){
    am.streaming = false;
    if (err.name === 'AbortError'){
      if (!am.content) chat.messages.pop();
      else { am.content += '\n\n*Stopped.*'; updateSpaceAnswer(am.content, false); }
      SP.busy = false; SP.ctl = null;
      setSpaceState('idle');
      resumeListenAfterSpeak();
    } else {
      am.error = true;
      am.content = am.content || (err.message || 'Something went wrong. Please try again.');
      SP.busy = false; SP.ctl = null;
      updateSpaceAnswer(am.content, true);
      setSpaceState('idle');
      resumeListenAfterSpeak();
    }
  } finally {
    SP.busy = false; SP.ctl = null;
    saveChats(); renderSidebar();
    if (!SP.open) renderChat();
  }
}

/* ----- camera vision (MediaPipe face + hands) ----- */
const MP_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const SP_FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const SP_GEST_MODEL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';
let spLandmarker = null, spRecognizer = null, spCamStream = null, spCamLoop = 0, spCamRun = 0;
async function spaceLoadModels(){
  if (spLandmarker && spRecognizer) return;
  const {FaceLandmarker, GestureRecognizer, FilesetResolver} = await import(MP_BASE + '/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(MP_BASE + '/wasm');
  if (!spLandmarker){
    const make = d => FaceLandmarker.createFromOptions(files, {baseOptions:{modelAssetPath:SP_FACE_MODEL, delegate:d}, runningMode:'VIDEO', numFaces:1, outputFaceBlendshapes:true});
    spLandmarker = await make('GPU').catch(() => make('CPU'));
  }
  if (!spRecognizer){
    const make = d => GestureRecognizer.createFromOptions(files, {baseOptions:{modelAssetPath:SP_GEST_MODEL, delegate:d}, runningMode:'VIDEO'});
    spRecognizer = await make('GPU').catch(() => make('CPU'));
  }
}
async function spaceToggleCam(){
  const btn = $('#spaceCam');
  if (spCamStream){ spaceStopCam(); return; }
  if (spCamRun) return;
  const run = ++spCamRun;
  btn.disabled = true; btn.textContent = '◉ Loading…';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640}, height:{ideal:480}, facingMode:'user'}});
    if (run !== spCamRun || !SP.open){ stream.getTracks().forEach(x => x.stop()); return; }
    spCamStream = stream; spVideo.srcObject = stream; await spVideo.play(); spVideo.classList.add('live');
    await spaceLoadModels();
    if (run !== spCamRun) return;
    btn.textContent = '◉ Camera on'; btn.classList.add('on'); btn.disabled = false;
    let lastT = 0, working = false;
    const tick = () => {
      if (run !== spCamRun || !SP.open || !spCamStream){ spCamLoop = 0; return; }
      const now = performance.now();
      if (!working && spVideo.readyState >= 2 && now - lastT > 60){
        working = true; lastT = now;
        try {
          const fr = spLandmarker.detectForVideo(spVideo, now);
          const pts = fr.faceLandmarks?.[0];
          if (pts){
            const shapes = Object.fromEntries((fr.faceBlendshapes?.[0]?.categories || []).map(c => [c.categoryName, c.score]));
            SP.face = {x:spClamp((.5 - pts[1].x) * 2.4, -1, 1), y:spClamp((pts[1].y - .5) * 2.2, -1, 1), open:shapes.jawOpen || 0};
            SP.faceAt = now;
          }
          const gr = spRecognizer.recognizeForVideo(spVideo, now);
          const hands = gr.landmarks || [];
          SP.hands = hands.length;
          let gest = '';
          if (gr.gestures?.[0]?.[0] && gr.gestures[0][0].score > .6) gest = gr.gestures[0][0].categoryName;
          const open = gest === 'Open_Palm' || gest === 'Victory' || gest === 'Thumb_Up';
          SP.handOpen = open || hands.length >= 2;
          if (hands.length){
            const palm = hands[0][9] || hands[0][0];
            SP.handAt = now;
            SP.handX = spClamp((.5 - palm.x) * 2.4, -1, 1);
            SP.handY = spClamp((palm.y - .5) * 2.2, -1, 1);
          }
          if (open && gest !== spLastGest && now - spLastGestAt > 1500){
            spLastGestAt = now; SP.shocks.push(now);
            if (SP.state === 'idle' && !SP.busy) saySpaceStatus('Hello! Wave received.');
          }
          spLastGest = gest;
        } catch (err){ console.warn('SPACE vision:', err); }
        working = false;
      }
      spCamLoop = requestAnimationFrame(tick);
    };
    tick();
  } catch (err){
    console.warn('SPACE camera failed:', err);
    if (run === spCamRun){
      spaceStopCam();
      saySpaceStatus(err?.name === 'NotAllowedError' ? 'Camera permission was refused. Allow the camera, then try again.' : 'Camera or vision model could not start. Check your camera and internet.', 5000);
    }
  }
}
function spaceStopCam(){
  spCamRun++;
  cancelAnimationFrame(spCamLoop); spCamLoop = 0;
  if (spCamStream){ spCamStream.getTracks().forEach(x => x.stop()); spCamStream = null; }
  spVideo.classList.remove('live'); spVideo.srcObject = null;
  SP.face = null; SP.hands = 0; SP.handOpen = false; spLastGest = '';
  const b = $('#spaceCam'); b.textContent = '◉ Camera'; b.classList.remove('on'); b.disabled = false;
}

/* ----- open / close ----- */
function updateSpaceSound(){
  const b = $('#spaceSound');
  b.textContent = spMuted ? '🔇 Voice' : '🔊 Voice';
  b.classList.toggle('on', !spMuted);
}
function openSpace(){
  if (SP.open) return;
  if (busy) abortCtl?.abort();
  SP.open = true; SP.t0 = performance.now(); SP.last = 0; SP.shocks = []; SP.energy = .15;
  $('#spaceText').innerHTML = '';
  updateSpaceSound();
  setSpaceState('idle');
  spEl.hidden = false;
  SP.raf = requestAnimationFrame(spDraw);
}
function closeSpace(){
  if (!SP.open) return;
  SP.open = false;
  clearTimeout(spStatusTimer);
  cancelAnimationFrame(SP.raf); SP.raf = 0;
  spaceStopRec(false); stopSpeaking(); spaceStopCam(); spaceStopMicStream();
  if (SP.ctl){ try { SP.ctl.abort(); } catch {} SP.ctl = null; }
  const b = $('#spaceMic'); b.classList.remove('on'); b.setAttribute('aria-pressed', 'false');
  spEl.hidden = true;
  renderChat(); renderSidebar();
  inputEl.focus();
}

$('#spaceBtn').onclick = openSpace;
$('#spaceClose').onclick = closeSpace;
$('#spaceCam').onclick = spaceToggleCam;
$('#spaceMic').onclick = () => spaceToggleMic();
$('#spaceSound').onclick = () => {
  spMuted = !spMuted;
  if (spMuted && SP.state === 'speaking'){ stopSpeaking(); setSpaceState('idle'); resumeListenAfterSpeak(); }
  updateSpaceSound();
};
$('#spaceForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#spaceInput').value.trim();
  if (!v || SP.busy) return;
  $('#spaceInput').value = '';
  spaceAsk(v);
});
spEl.addEventListener('pointermove', e => {
  SP.px = spClamp(e.clientX / innerWidth * 2 - 1, -1, 1);
  SP.py = spClamp(e.clientY / innerHeight * 2 - 1, -1, 1);
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && SP.open && !dlg.open){ e.preventDefault(); closeSpace(); }
});

/* ---------------- init ---------------- */
updateStatus();
renderSidebar();
renderChat();
inputEl.focus();
