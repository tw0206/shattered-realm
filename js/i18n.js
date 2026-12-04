'use strict';
// ================= 多國語言 =================
// 做法：程式裡的中文照舊寫，只是每一段都包在 TR(...) 或 TR`...` 裡。語言是繁體中文時原樣輸出；
// 其他語言時，把字串依 HTML 標籤切成一段一段，各自到對照表（js/lang_xx.js）查翻譯，查不到的那一段維持中文。
// 語言在遊戲一開始就決定（資料表載入時就要翻好），所以切換語言會重新載入頁面。
// 切段規則要跟 test/i18n_extract.js 完全一樣（那支程式負責把所有文字抽出來給人翻譯）。
const I18N = (() => {
  const NAMES = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語', ko: '한국어' };
  const dicts = (typeof I18N_DICT !== 'undefined' && I18N_DICT) || {}, avail = ['zh-TW'].concat(Object.keys(NAMES).filter(k => dicts[k]));
  let lang = 'zh-TW';
  try { const s = localStorage.getItem('sj_lang'), nav = (navigator.language || 'zh-TW').toLowerCase();
    lang = s && avail.includes(s) ? s : nav.startsWith('zh') ? (/cn|hans|sg/.test(nav) && avail.includes('zh-CN') ? 'zh-CN' : 'zh-TW') : avail.find(k => nav.startsWith(k)) || (avail.includes('en') ? 'en' : 'zh-TW'); } catch (e) {}
  const dict = lang === 'zh-TW' ? null : dicts[lang], CJK = /[\u4e00-\u9fff]/, PH = '\u0001', INLINE = /^<\/?(b|i|u|em|strong|span|small|font|sup|sub|a)\b/i, miss = new Set();
  // 一段文字（可以夾著行內標籤）→ 翻譯後的文字；查不到就回傳 null
  function run(toks) {
    let a = 0, b = toks.length; while (a < b && toks[a].tag) a++; while (b > a && toks[b - 1].tag) b--;
    const mid = toks.slice(a, b); if (!mid.some(k => k.t && CJK.test(k.t))) return null;
    let n = 0, tn = 0; const tags = {}, ph = [], stack = [];
    let key = mid.map(k => { if (k.t !== undefined) return k.t;
      if (k.tag[1] === '/') { const o = stack.pop(), name = o ? '</' + o + '>' : '<' + (++tn) + '/>'; tags[name] = k.tag; return name; }
      const id = ++tn; stack.push(id); tags['<' + id + '>'] = k.tag; return '<' + id + '>'; }).join('');
    for (const id of stack) { const o = '<' + id + '>', v = tags[o]; delete tags[o]; tags['<' + id + '/>'] = v; key = key.replace(o, '<' + id + '/>'); }
    key = key.replace(/&nbsp;/g, ' ').replace(/\u0001(\d+)\u0001/g, (_, i) => { ph.push(+i); return '{' + (n++) + '}'; });
    const pre = key.match(/^\s*/)[0], post = key.match(/\s*$/)[0]; key = key.trim();
    const tr = dict[key]; if (tr === undefined) { miss.add(key); return null; }
    const res = tr.replace(/\{(\d+)\}/g, (m, i) => ph[+i] === undefined ? m : PH + ph[+i] + PH).replace(/<\/?\d+\/?>/g, m => tags[m] === undefined ? '' : tags[m]);
    return toks.slice(0, a).map(k => k.tag).join('') + pre + res + post + toks.slice(b).map(k => k.tag).join('');
  }
  const attrs = tag => CJK.test(tag) ? tag.replace(/((?:title|placeholder|alt|data-tip)=")([^"]*)(")/g, (m, p, v, q) => { if (!CJK.test(v)) return m; const r = run([{ t: v }]); return r === null ? m : p + r.replace(/"/g, '&quot;') + q; }) : tag;
  function trRaw(raw) {
    if (!CJK.test(raw)) return raw;
    const toks = [], re = /<\/?[a-zA-Z!][^<>]*>/g; let last = 0, m;
    while ((m = re.exec(raw))) { if (m.index > last) toks.push({ t: raw.slice(last, m.index) }); toks.push({ tag: attrs(m[0]), inline: INLINE.test(m[0]) }); last = m.index + m[0].length; }
    if (last < raw.length) toks.push({ t: raw.slice(last) });
    let out = '', cur = [];
    const flush = () => { if (!cur.length) return; const r = run(cur); out += r === null ? cur.map(k => k.t !== undefined ? k.t : k.tag).join('') : r; cur = []; };
    for (const k of toks) { if (k.tag && !k.inline) { flush(); out += k.tag; } else cur.push(k); }
    flush(); return out;
  }
  const sCache = new Map(), tCache = new WeakMap();
  function TR(s) {
    if (typeof s === 'string') { if (!dict) return s; let r = sCache.get(s); if (r === undefined) { r = trRaw(s); sCache.set(s, r); } return r; }
    const n = arguments.length - 1;   // 樣板字串：s 是固定文字的陣列，後面的參數是 ${} 的值
    if (!dict) { let o = s[0]; for (let i = 0; i < n; i++) o += arguments[i + 1] + s[i + 1]; return o; }
    let p = tCache.get(s);
    if (!p) { let raw = s[0]; for (let i = 0; i < n; i++) raw += PH + i + PH + s[i + 1]; const parts = trRaw(raw).split(/\u0001(\d+)\u0001/); p = { txt: [], idx: [] }; for (let i = 0; i < parts.length; i++) (i & 1 ? p.idx : p.txt).push(i & 1 ? +parts[i] : parts[i]); tCache.set(s, p); }
    let o = p.txt[0]; for (let i = 0; i < p.idx.length; i++) o += arguments[p.idx[i] + 1] + p.txt[i + 1]; return o;
  }
  return { lang, avail, NAMES, dict, miss, TR, trRaw, set(l) { try { localStorage.setItem('sj_lang', l); } catch (e) {} location.reload(); } };
})();
const TR = I18N.TR;
// 直接寫在網頁上的字（index.html）：其他程式還沒開始抓元素之前先翻好。網頁是一邊讀一邊執行的，所以 index.html 裡分兩次呼叫，每次只處理還沒翻過的區塊
I18N.page = function () { if (!I18N.dict) return; document.documentElement.lang = I18N.lang;
  for (const el of Array.from(document.body.children)) { if (el._i18n || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue; el._i18n = true; if (!/[一-鿿]/.test(el.innerHTML)) continue; const h = I18N.trRaw(el.innerHTML); if (h !== el.innerHTML) el.innerHTML = h; }
  document.title = TR(document.title); };
// 中文以外的語言：字比較長，上方工具列縮小一點、選角畫面的直排名字改成橫排、按鈕取消字距
// 英文等拉丁字母的語言再加上：原本為中文設計的楷體與大字距不適合，換成一般的西文字型
if (I18N.dict && !/^zh/.test(I18N.lang) && typeof document !== 'undefined') { const st = document.createElement('style'); st.id = 'i18nCss';
  st.textContent = `html[lang] #top{gap:6px;font-size:12px;padding:0 8px}html[lang] #top b{font-size:14px}html[lang] #top button{padding:4px 6px;font-size:12px;letter-spacing:0}
  html[lang] button{letter-spacing:0!important}
  html[lang] #rfil .fg>span{width:64px;font-size:13px;letter-spacing:0}
  html[lang] #stage .vname{writing-mode:horizontal-tb;flex-direction:column-reverse;gap:0}html[lang] #stage .seal{writing-mode:horizontal-tb;transform:none}
  html[lang] #hinfo .tabs div{font-size:15px;padding:11px 2px 9px;letter-spacing:0}` + (/^(ja|ko)/.test(I18N.lang) ? '' : `
  html[lang] *{letter-spacing:normal!important;font-family:"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif!important}
  html[lang] h1,html[lang] h2,html[lang] h3,html[lang] #title .tsub,html[lang] #title .tbtns button,html[lang] .mhead .sub,html[lang] #loader .lt,html[lang] #loader .ls{font-family:Georgia,"Palatino Linotype","Times New Roman",serif!important}
  html[lang] #title h1{font-size:min(9.5vw,84px)!important;margin-left:0!important;text-align:center}html[lang] #title .tsub{margin-left:0!important}
  html[lang] #title .tbtns button{padding-left:0!important}`);
  document.head.appendChild(st); }
if (typeof module !== 'undefined') module.exports = I18N;
