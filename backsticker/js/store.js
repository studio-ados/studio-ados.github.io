/* 저장과 지갑 ------------------------------------------------------------
   밥풀: 놀면서 버는 돈. 마트 팩, 사진 틀, 쪽지와 바꾼다
   돈으로 사는 것: 스티커 팩과 쪽지 무제한. 한 번 사면 계속 쓴다. 계산은 Device.till이 하고 여기는 받은 물건만 적는다
   이 기기에 먼저 저장하고, 로그인한 사람은 자기만 보는 칸에도 저장한다.
------------------------------------------------------------------------ */
(function () {
  const KEY = 'moreum.v1', /* 첫 캐릭터 이름 그대로. 바꾸면 전에 하던 게 사라진다 */ PACKS = Stickers.PACKS, BASIC = PACKS[0].items;
  const fresh = () => ({ v: 1, ts: 0, nick: '', rice: 50, free: 2, pen: 0, packs: ['basic'], notes: [], loose: {}, kase: [...BASIC], back: [{ id: 'babo', x: -6, y: -62, r: -.1, by: '', q: 1 }], deco: [], frames: ['ink', 'white'], frame: 'ink', games: 0, wins: 0, streak: 0, best: null, snd: 1, seen: {}, room: [3, 2], klass: '', hat: '', last: 0, bao: 1, u: '', vow: 0, mute: [] });
  /* 직접 쓰는 글자 거르기. 다 걸러낼 수는 없어서 신고·차단이 같이 있다. OK는 나쁜 말이 우연히 들어 있는 멀쩡한 말 */
  const BAD = ['시발', '씨발', '시팔', '씨팔', '시바', '씨바', 'ㅅㅂ', 'ㅆㅂ', '씹새', '씹년', '씹창', '씹할', '쌍년', '썅', '병신', '븅신', '빙신', '병쉰', 'ㅂㅅ', '지랄', 'ㅈㄹ', '좆', '좇', '젓같', '존나', '졸라', '개새', '새끼', '호로자', '미친년', '미친놈', '창녀', '걸레', '보지', '자지', '잠지', '섹스', '자위', '딸딸', '야동', '강간', '성폭', '몰카', '년아', '엠창', '느금', '니미럴', '니미랄', '니애미', '애미', '장애인', '한남', '한녀', '김치녀', '된장녀', '맘충', '급식충', '틀딱', '짱깨', '쪽바리', '깜둥', '자살', '죽어', '뒈져', '재기해', '엿먹', 'fuck', 'shit', 'sex', 'bitch', 'porn', 'pussy', 'cunt', 'nigg'];
  const OK = /[안못]보지|보지[도는]?[마말않못]|[안못]자지|자지[도는]?[마말않못]|[다역택혹몇잠접가도]시[발바팔]|시발점|시바견|[저가날글맘솜말불]씨[발바팔]|한남(?:동|역|대교)|새끼(?:손|발|줄|판다|곰|고양|강아|오리)|졸라맨|(?:그만|자꾸|계속)졸라|걸레질|물걸레|[소작내]년아|(?:파|겨|워|려|퍼|아)죽어|죽어[도가]|[의모상혼각]자위/g;
  const clean = t => { const w = String(t).toLowerCase(), q = w.replace(/[\s0-9.,!?~_*^\-|]/g, '').replace(OK, '·'); return (w.match(/\d/g) || []).length < 7 && !BAD.some(b => q.includes(b)); }; // 숫자 일곱 개부터는 전화번호로 본다
  const tidy = (t, n) => [...String(t ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff|<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('');

  /* 이름은 전부 '○○바오'. 앞은 네 글자까지 */
  const bao = t => { const q = [...tidy(t, 12).replace(/\s*바오$/, '')].slice(0, 4).join('').trim(); return q ? q + '바오' : ''; };
  const fine = v => clean(v.replace(/바오$/, '')); // '택시바오'처럼 바오와 이어져서 걸리는 일이 없게 앞만 본다
  const nickOf = t => { const v = bao(t); return v && fine(v) ? v : '무슨바오'; };
  const TAKEN = ['푸바오', '러바오', '아이바오', '루이바오', '후이바오', '슈바오']; // 동물원에 사는 진짜 판다들
  // 예전에 하던 것 이어받기: 이름에 바오를 붙이고, 스티커를 판다 몸에 맞는 자리로 옮긴다
  const OLD = { 지각대장: '지각바오', 반장: '반장바오', 졸린애: '졸린바오', 눈치백단: '눈치바오', 급식왕: '급식바오', 전학생: '전학바오', 엄친아: '엄친바오' };
  // 그림을 바꾼 스티커: 갖고 있던 것은 새 것으로 바꿔 준다
  const SWAP = { exit: 'home', yep: 'snooze', lupin: 'closed', coffee: 'charge', monday: 'dnd', nope: 'unread', tv: 'lost', form: 'earth' }, now = id => SWAP[id] || id;
  function adopt(j) {
    const q = { ...fresh(), ...j, bao: 1 }, arr = a => Array.isArray(a) ? a : []; if (+j.glue > 0) q.rice += Math.min(500, Math.floor(+j.glue)) * 20; delete q.glue; delete q.sub; // 없어진 돈(딱풀)은 밥풀로 바꿔 준다
    q.mute = arr(q.mute).filter(k => k && typeof k.k === 'string').slice(-60);
    q.packs = [...new Set(q.packs.map(p => p === 'work' ? 'home' : p))]; q.kase = [...new Set(q.kase.map(now))]; q.loose = Object.fromEntries(Object.entries(q.loose || {}).map(([k, n]) => [now(k), n])); q.back = arr(q.back).map(k => ({ ...k, id: now(k.id) })); q.deco = arr(q.deco).filter(Array.isArray).map(([id, ...k]) => [now(id), ...k]);
    if (j.bao) return q;
    if (q.nick) q.nick = nickOf(q.nick); q.deco = q.deco.map((k, i) => [k[0], ...Bao.SPOTS[i % 6], k[3] || 0]);
    q.back = q.back.map(k => { const [x, y] = Bao.snap(k.x, k.y); return { ...k, x, y, by: OLD[k.by] || (k.by ? nickOf(k.by) : '') }; }); return q;
  }

  let s = fresh(), doc = null, timer = 0, busy = false, dirty = false; const subs = [];
  const okState = j => j && typeof j === 'object' && j.v === 1 && Array.isArray(j.packs) && Array.isArray(j.kase);
  let had = false; try { const j = JSON.parse(localStorage.getItem(KEY)); if (okState(j)) { s = adopt(j); had = true; } } catch (e) { /* 저장소가 막힌 화면 */ }
  // 앱: 폰이 자리를 비우느라 위 저장을 지웠으면 안쪽에 둔 한 벌로 되살린다
  async function restore() { if (had || !Device.kept) return; try { const j = JSON.parse(await Device.kept()); if (okState(j)) s = adopt(j); } catch (e) { /* 처음 켠 폰 */ } }

  const has = id => id.startsWith('note:') ? s.notes.includes(id) : !!Stickers.packOf[id] && s.packs.includes(Stickers.packOf[id].id);
  const can = id => has(id) || (s.loose[id] || 0) > 0;
  function deck() { const d = s.kase.filter(i => Stickers.valid(i) && can(i)); for (const b of BASIC) { if (d.length >= 5) break; if (!d.includes(b)) d.push(b); } return d; }
  async function push() { // 한 번에 하나씩만 쓴다
    if (!doc || busy) { dirty = !!doc; return; } busy = true; dirty = false;
    try { await doc.set(JSON.parse(JSON.stringify(s))); } catch (e) { /* 이 기기에는 이미 저장됨 */ } busy = false; if (dirty) push();
  }
  function save(quiet) {
    s.ts = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 위와 같음 */ }
    if (!quiet) subs.forEach(f => f(s)); clearTimeout(timer); timer = setTimeout(() => { push(); Device.keep?.(JSON.stringify(s)); }, 1500);
  }
  // 로그인한 사람: 다른 기기에서 하던 것 이어받기
  async function link() {
    if (!window.claude?.use) return;
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      const d = db.doc(`data/users/${id}/save`); let snap = await d.get();
      for (let i = 0; i < 4 && snap.metadata?.fromCache; i++) { await new Promise(r => setTimeout(r, 2500)); snap = await d.get(); } if (snap.metadata?.fromCache) return; // 서버 답을 듣기 전에는 덮어쓰지 않는다
      if (snap.exists) { const j = snap.data(); if (okState(j) && (j.games > s.games || (j.games === s.games && j.ts > s.ts))) { s = adopt(JSON.parse(JSON.stringify(j))); subs.forEach(f => f(s, true)); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 위와 같음 */ } } }
      doc = d; if (dirty || (s.ts && !snap.exists)) push();
    } catch (e) { /* 이 기기 저장만으로도 게임은 된다 */ }
  }

  const Store = {
    get s() { return s; }, set s(v) { if (okState(v)) s = adopt(v); }, save, link, restore, has, can, deck, fresh, on: f => subs.push(f),
    earn(n) { s.rice += Math.max(0, Math.round(n)); save(); },
    pay(n) { if (s.rice < n) return false; s.rice -= n; return true; },
    // 돈 주고 산 것(팩 이름 / note 쪽지 무제한 / all 전부)을 적는다. 되찾기에서도 부르므로 이미 있으면 그냥 지나간다. 돌려주는 값은 새로 생긴 개수
    give(keys) {
      const all = PACKS.filter(p => p.pay === 'shop').map(p => p.id).concat('note'), want = new Set([].concat(keys).flatMap(k => k === 'all' ? all : k).filter(k => all.includes(k))), news = PACKS.filter(p => want.has(p.id) && !s.packs.includes(p.id)), pen = want.has('note') && !s.pen ? 1 : 0;
      if (pen) s.pen = 1; if (news.length) { s.packs.push(...news.map(p => p.id)); s.kase = [...new Set([...news.flatMap(p => p.items.slice(0, 2)), ...s.kase])].slice(0, 12); } if (pen || news.length) save(); return news.length + pen;
    },
    addPack(p) { if (!s.packs.includes(p.id)) s.packs.push(p.id); const old = s.kase.filter(i => !BASIC.includes(i) || Math.random() < .4); s.kase = [...new Set([...p.items, ...old])].slice(0, 12); save(); },
    addNote(id) { if (!s.notes.includes(id)) s.notes.unshift(id); s.notes = s.notes.slice(0, 12); s.kase = [id, ...s.kase.filter(i => i !== id)].slice(0, 12); save(); },
    addLoose(id) { if (has(id)) return false; s.loose[id] = (s.loose[id] || 0) + 1; if (!s.kase.includes(id)) s.kase = [id, ...s.kase].slice(0, 12); return true; },
    use(id) { if (!has(id) && s.loose[id]) { if (--s.loose[id] <= 0) { delete s.loose[id]; s.kase = s.kase.filter(i => i !== id); } save(true); } },
    toggle(id) { if (s.kase.includes(id)) { if (s.kase.length <= 4) return 'min'; s.kase = s.kase.filter(i => i !== id); } else { if (s.kase.length >= 12) return 'max'; s.kase.push(id); } save(); return 'ok'; },
    /* 친구랑: 나를 가리키는 아무 뜻 없는 번호(신고와 차단에만 쓴다), 차단한 사람들 */
    uid() { if (!/^[a-z0-9]{12}$/.test(s.u)) { s.u = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join(''); save(true); } return s.u; },
    muted: k => !!k && s.mute.some(q => q.k === k), mute(k, n) { if (k && !Store.muted(k)) s.mute = [...s.mute, { k, n, t: Date.now() }].slice(-60); save(true); }, unmute(k) { s.mute = s.mute.filter(q => q.k !== k); save(true); },
    // 난이도: 처음엔 봐주고, 연승하면 눈치가 빨라진다
    ease() { return s.games < 1 ? 1 : s.games < 2 ? .6 : s.games < 3 ? .3 : Math.max(-.45, Math.min(.5, -.12 * s.streak)); },
  };

  Object.assign(Store, { clean, fine, tidy, bao, nickOf, TAKEN, idOf: id => typeof id === 'string' && Stickers.valid(id) && (!id.startsWith('note:') || clean(id.slice(5))) ? id : 'babo' });
  window.Store = Store;
})();
