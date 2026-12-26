/* 전체를 잇는 곳 ----------------------------------------------------------
   홈 → 조회(게임) → 내 등 공개 → 결과 → 집에 가서 등에 붙은 것 떼기
------------------------------------------------------------------------ */
(function () {
  const { h, btn, sheet, close, toast, fit } = UI, { clamp, hash } = Ink, $ = id => document.getElementById(id);
  const app = $('app'), stage = $('stage'), g = stage.getContext('2d'), pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), mix = a => [...a].sort(() => Math.random() - .5);
  const App = { W: 390, H: 700, pageW: 390, scr: 'load', resultH: 384, dim: on => $('bar').classList.toggle('dim', on) }; window.App = App;
  let scene = null, eng = null, match = null, dpr = 1, dmax = 3, last = 0, slow = 0, R = null;

  Object.defineProperties(App, { scene: { get: () => scene }, eng: { get: () => eng } });

  /* ---- 화면 크기 ---- */
  function size() {
    App.W = app.clientWidth; App.H = app.clientHeight; App.pageW = App.W; dpr = Math.min(dmax, window.devicePixelRatio || 1);
    const w = Math.round(App.W * dpr), k = Math.round(App.H * dpr); if (stage.width !== w || stage.height !== k) { stage.width = w; stage.height = k; } lay();
  }
  function lay() {
    if (!scene) return; const s = App.scr, H = App.H;
    if (s === 'match') { scene.layout(App.W, H, dpr); $('btn-look').style.height = scene.L.bh + 'px'; }
    else if (s === 'home') { const p = $('panel').offsetHeight; scene.layout(App.W, H, dpr, 128, p + 14); $('btn-flip').style.top = Math.max(118, scene.L.gy - 294 * scene.L.s - 80) + 'px'; }
    else if (s === 'deco') scene.layout(App.W, H, dpr, 62, $('deco-ui').offsetHeight + 4);
    else if (s === 'lobby') scene.layout(App.W, H, dpr, 106, $('lobby-ui').offsetHeight + 6);
    else if (s === 'result') scene.layout(App.W, H, dpr, 60, 30);
  }
  function go(scr, sc) { App.scr = scr; app.dataset.scr = scr; scene = sc; document.body.classList.remove('rear'); $('bar').classList.remove('dim'); lay(); UI.ink(app); lay(); }

  /* ---- 매 프레임 ---- */
  function loop(now) {
    requestAnimationFrame(loop); const raw = (now - last) / 1000, dt = clamp(raw, 0, .05), t = now / 1000; last = now; if (!scene) return;
    const page = $('page').classList.contains('on'); if (page) Shop.tick(t); if (UI.open) Shop.tickSheet(t);
    if (match) wire(now); if (page) return;
    const stop = UI.open && App.scr === 'match' && !match; if (UI.open && !match && App.scr !== 'match' && Math.floor(now / 90) === Math.floor((now - raw * 1000) / 90)) return;
    if (!stop) scene.step(dt); g.setTransform(dpr, 0, 0, dpr, 0, 0); scene.frame(g);
    // 느린 폰이면 해상도를 한 단계 낮춘다
    if (App.scr === 'match' && raw < .25) { slow = slow * .97 + raw * .03; if (slow > .027 && dmax > 1.5) { dmax = Math.max(1.5, Math.min(dmax, window.devicePixelRatio || 1) - .5); slow = 0; size(); } }
  }

  /* ---- 손가락 ---- */
  const at = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  stage.addEventListener('pointerdown', e => { if (!scene || e.button > 0) return; try { stage.setPointerCapture(e.pointerId); } catch (_) { /* 이미 떼어진 손가락 */ } scene.down(...at(e), e.pointerId); });
  stage.addEventListener('pointermove', e => scene?.move(...at(e), e.pointerId));
  for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, e => scene?.up(e.pointerId));
  stage.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // 아이폰에서 화면이 딸려 내려오지 않게
  document.addEventListener('contextmenu', e => { if (!e.target.closest('input,.shot')) e.preventDefault(); });
  document.addEventListener('gesturestart', e => e.preventDefault());

  /* ---- 공통 표시 ---- */
  function coins() {
    const n = String(Store.s.rice); $('coin-rice').replaceChildren(h('i', { icon: 'rice' }), h('b', {}, n)); document.querySelectorAll('[data-coin]').forEach(e => e.textContent = n);
  }
  // 1 소리와 진동 → 2 진동만(되는 폰에서) → 0 둘 다 끔
  function sound() { const v = Store.s.snd === 2 && !Device.canBuzz ? 0 : Store.s.snd; Snd.mute(v !== 1); Snd.shake(v > 0); $('btn-sound').innerHTML = UI.ICON[v === 1 ? 'on' : v ? 'buzz' : 'off']; $('btn-sound').setAttribute('aria-label', v === 1 ? (Device.canBuzz ? '소리 끄고 진동만' : '소리 끄기') : v ? '진동도 끄기' : '소리 켜기'); }
  Store.on(coins);

  /* ---- 홈 ---- */
  App.homeUI = () => {
    if (App.scr !== 'home') return; const S = Store.s, n = S.back.length, f = $('btn-flip'), turned = !!scene.tt; $('btn-name').textContent = S.nick || '이름 정하기';
    f.querySelector('span').textContent = turned ? '앞 보기' : '등 보기'; f.querySelector('em').textContent = !turned && n ? String(n) : ''; f.classList.toggle('nag', !turned && n > 0);
    const b = $('btn-play').querySelector('b'); b.textContent = S.games ? '조회 나가기' : S.seen.peel ? '복수하러 가기' : '조회 나가기';
  };
  App.home = (turned = 0) => {
    visit = false; Shop.leave(); $('page').classList.remove('on'); close(true); match = eng = null; if (Net.room || Net.state !== 'off') Net.leave(); go('home', new Scenes.Home(App)); if (turned && Store.s.back.length) { scene.tt = 1; scene.turn = 1; }
    Snd.duck(false); Snd.bgm('home'); coins(); App.homeUI(); tabs();
  };
  App.peeled = k => {
    const S = Store.s, first = !S.seen.peel; S.seen.peel = 1; S.rice += 3; const got = Store.addLoose(k.id); Store.save(); Snd.play('coin'); App.homeUI();
    if (first) { toast('누가 붙였을까? 범인은 이따 잡기로'); if (!S.back.length) setTimeout(() => { if (App.scr === 'home' && scene.tt && !UI.open) scene.flip(false); }, 900); return; }
    toast(`${k.by ? k.by + '가 붙인 거. ' : ''}밥풀 +3${got ? ', 스티커북에 넣음' : ''}`);
  };
  function tabs() { // 아래 세 칸 그림
    const D = Math.min(3, window.devicePixelRatio || 1), put = (id, fn) => { const cv = $(id).querySelector('canvas'), c = fit(cv, 74, 56); fn(c); }, held = Store.deck();
    put('btn-deco', c => { c.translate(37, 92); c.scale(.32, .32); Bao.draw(c, { head: 1, face: 'smug', mark: 'none', lw: 1.7, on: q => { Stickers.draw(q, held[0], 66, -250, 78, .2); Stickers.draw(q, held[1] || 'poop', -82, -152, 70, -.2); } }); });
    put('btn-book', c => { held.slice(0, 3).forEach((id, i) => Stickers.draw(c, id, 18 + i * 19, 31 - (i % 2) * 5, 40, (i - 1) * .24)); });
    put('btn-shop', c => { const p = Stickers.PACKS; [p[3], p[5]].forEach((q, i) => { c.save(); c.translate(9 + i * 24, 5 - i * 2); c.rotate((i - .5) * .16); Shop.pouch(c, q, 38, 48); c.restore(); }); }); return D;
  }
  // 이름표: 앞 네 글자만 정하고 '바오'는 늘 붙어 있다
  const NICKS = ['꿀잠', '칼퇴', '새우잠', '집순이', '배고파', '떡볶이', '월요병', '콩떡', '이불속', '맨뒷줄', '눈치밥', '내일부터'];
  function naming(then) {
    const inp = h('input', { id: 'nick', maxlength: '4', placeholder: '무슨', value: Store.s.nick.replace(/바오$/, '') || '이따', 'aria-label': '바오 앞에 붙일 이름', autocomplete: 'off', enterkeyhint: 'done' });
    const ok = () => { const v = Store.bao(inp.value); if (!v) return toast('이름은 알아야 함'); if (Store.TAKEN.includes(v)) return toast('그 이름은 진짜 판다가 쓰는 중'); if (!Store.fine(v)) return toast('그 이름은 출석부에 못 적음'); Store.s.nick = v; Store.save(); close(true); App.homeUI(); then?.(); };
    const wide = () => { inp.style.width = Math.ceil(Art.width(document.createElement('canvas').getContext('2d'), inp.value || '무슨', 27)) + 8 + 'px'; }; // '바오'가 이름 바로 뒤에 붙어 다니게
    const any = () => { inp.value = pick(NICKS.filter(n => n !== inp.value)); wide(); }; wide(); inp.addEventListener('input', wide);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) ok(); }); sheet([h('h2', {}, '이름표'), h('p.sub', {}, '무슨 바오? 앞에 네 글자까지'), h('label.bao', {}, inp, h('b', {}, '바오')), h('div.row', {}, btn('아무거나', any, 'white', { id: 'btn-nick-any' }), btn('이걸로', ok, 'hi', { id: 'btn-nick-ok' }))], { label: '이름 정하기', cls: 'mid', top: true });
  }

  /* ---- 조회(게임) ---- */
  const ALL = Stickers.PACKS.flatMap(p => p.items), DECO_AT = Bao.SPOTS;
  const botDeco = () => mix(ALL).slice(0, Math.floor(rnd(0, 3.2))).map((id, i) => [id, DECO_AT[i][0] + Math.round(rnd(-8, 8)), DECO_AT[i][1] + Math.round(rnd(-8, 8)), +rnd(-.3, .3).toFixed(2)]);
  // 봇들은 여러 팩을 섞어 쓴다. 내 등에 붙어 온 걸 보고 갖고 싶어지라고
  const botPool = () => { const P = Stickers.PACKS; return [...mix(P[0].items).slice(0, 3), ...mix(P.slice(1)).slice(0, 3).flatMap(p => mix(p.items).slice(0, 2))]; };
  function begin(o, tut) {
    Shop.leave(); $('page').classList.remove('on'); close(true); eng = new Engine(o); const S = Store.s, sb = $('tag-score').querySelector('b'), bb = $('tag-back').querySelector('b'), ck = $('clock'); let shown = -1;
    const bump = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }; sb.textContent = '0'; bb.textContent = '모름'; $('bar').classList.remove('dim');
    const v = new MatchView(eng, { deck: Store.deck(), tut, onEnd: finish, hud: {
      score(n) { sb.textContent = String(n); bump($('tag-score')); }, back() { bump($('tag-back')); },
      rear(on) { document.body.classList.toggle('rear', on); }, dim: App.dim, time(sec) { const n = Math.ceil(sec); if (n === shown) return; shown = n; ck.textContent = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; ck.classList.toggle('hot', n <= 5 && n > 0 && eng.live); if (n <= 5 && n > 0 && eng.live) Snd.play('tick2'); } } });
    v.used = id => { Store.use(id); v.deck = Store.deck(); v.bag = v.bag.filter(Store.can); }; Snd.duck(false); Snd.bgm(null); go('match', v); Snd.play('mumble', 8); slow = 0; S.last = Date.now();
  }
  App.play = () => {
    const S = Store.s, first = S.games === 0, ids = first ? [4, 0, 5] : mix([0, 1, 2, 3, 4, 5, 6]).slice(0, 3); // 첫 판은 급식바오 뒤, 전학바오 앞
    begin({ seats: [{ kind: 'me', name: S.nick || '나', deco: S.deco, hat: Net.room ? mine() : '' }, ...ids.map(b => ({ kind: 'bot', bot: b, name: Engine.BOTS[b].name, deco: botDeco() }))], me: 0, ease: Store.ease(), pool: botPool() }, first);
  };
  function leave() {
    if (App.scr === 'match') { sheet([h('h2', {}, '조퇴할까?'), h('p.sub', {}, match ? '나가면 내 자리는 로봇이 대신 서 있어요.' : '이번 판 점수는 없던 일이 돼요.'), h('div.row', {}, btn('나갈래', () => { if (match) { match = null; toLobby(); } else App.home(); }), btn('계속 서 있기', () => close(), 'hi'))], { label: '나가기', cls: 'mid' }); return; }
    if (App.scr === 'deco') Store.save(); App.home();
  }

  // 폰의 뒤로 가기. 닫을 게 없으면 false
  App.back = () => {
    if (UI.open) { if (!UI.locked) close(); return true; } if ($('page').classList.contains('on')) { $('btn-back').click(); return true; }
    if (App.scr === 'home' || App.scr === 'load') return false; if (App.scr === 'result') App.home(1); else leave(); return true;
  };

  /* ---- 결과 ---- */
  function finish(res) {
    R = res; const S = Store.s, me = R.me; R.caughtBy = null; for (const q of eng.log) if (q.k === 'c' && q.w === eng.me) R.caughtBy = q.b; R.front = eng.seats[(eng.me + 1) % 4].i; R.multi = !!match || !!Net.room || visit;
    R.rice = 12 + Math.max(0, me.total) * 2 + [20, 10, 5, 3][me.rank - 1]; S.rice += R.rice; S.games++; if (me.rank === 1) { S.wins++; S.streak = Math.max(0, S.streak) + 1; } else if (me.rank > 2) S.streak = Math.min(0, S.streak) - 1; else S.streak = 0;
    R.best = S.games > 1 && S.best != null && me.total > S.best; if (S.best == null || me.total > S.best) S.best = me.total;
    const mineToo = me.on.filter(k => k.z < 2).slice(-10).map(k => ({ id: k.id, x: k.x, y: k.y, r: k.r, by: R.by(k.by).name })); S.back = [...S.back, ...mineToo].slice(-12); Store.save();
    if (match) Net.set({ h: null }); $('result').replaceChildren(); go('result', new Scenes.Reveal(App, R, decoOf(S.deco)));
  }
  const WHY = { // 왜 이 순위인지 한 줄로
    1: r => r.me.minus <= 4 ? '아무도 내 등을 못 건드림' : '많이 붙고 더 많이 붙임', 2: r => `${r.king.total - r.me.total}점만 더 붙였으면`, 3: r => r.me.minus > r.me.plus ? '붙인 것보다 붙은 게 많음' : '중간은 했다고 우기기 가능', 4: r => r.me.oops > 2 ? `${r.me.oops}번이나 들킴` : '내 등이 게시판이었음',
  };
  App.resultSheet = r => {
    if (App.scr !== 'result') return; const box = $('result'), me = r.me, head = me.rank === 1 ? h('h2', {}, h('em', {}, '왕바오')) : r.hogu.i === me.i ? h('h2', {}, h('em', {}, '호구바오'), ` ${me.rank}등`) : h('h2', {}, `${me.rank}등`);
    const icon = q => { const cv = h('canvas'), c = fit(cv, 36, 36); c.translate(18, 24); Bao.icon(c, 32, { face: q.rank === 1 ? 'smug' : q.i === r.hogu.i ? 'cry' : q.rank === 2 ? 'hm' : 'idle', mark: 'none', lw: 1.5, prop: Bao.propFor(q) }); return cv; };
    const got = h('div.got', {}, h('i', { icon: 'rice' }), h('b', {}, `+${r.rice}`), r.best && h('span', {}, '최고 기록!'), r.multi && Desk.met.size > 0 && btn('신고 · 차단', () => Desk.roster(), 'white', { id: 'btn-roster2' }));
    box.replaceChildren(h('div.top', {}, head, h('span', {}, '이름 누르면 등 보기')), h('p.why', {}, WHY[me.rank](r)), ...r.rows.map(q => h('button.rank' + (q.i === me.i ? '.me' : ''), { 'aria-label': `${q.rank}등 ${q.name} ${q.total}점, 등 보기`, 'data-i': q.i, onclick: () => { scene.peek?.(q.i); box.querySelectorAll('.rank').forEach(e => e.setAttribute('aria-pressed', String(+e.dataset.i === scene.who?.i))); } }, h('b', {}, String(q.rank)), icon(q), h('span.n', {}, q.name), h('span.d', {}, `붙임 ${q.plus} · 붙음 ${q.minus}`), h('b.s', {}, String(q.total)))), got,
      h('div.row', {}, btn('등짝네컷', () => photo(r), 'white', { id: 'btn-photo' }), btn(r.multi ? '교실로' : '한 판 더', () => r.multi ? toLobby() : App.play(), 'hi', { id: 'btn-again' }), btn('집에', () => App.home(1), 'white', { id: 'btn-home' })));
    UI.ink(box); if (!r.multi && Store.s.games === 1 && Store.s.back.length) setTimeout(() => { if (App.scr === 'result' && !UI.open) toast('집에 가면 등에 붙은 걸 뗄 수 있음'); }, 1600);
  };
  function photo(r) {
    const S = Store.s, img = h('img.shot', { alt: '등짝네컷 사진' }), F = Photo.FRAMES; let blob = null, url = null;
    const make = () => { const cv = Photo.make(r, { deco: decoOf(S.deco), frame: S.frame, nick: S.nick || '이따바오' }); cv.toBlob(b => { blob = b; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(b); img.src = url; }, 'image/png'); };
    const row = h('div.frames', { role: 'group', 'aria-label': '사진 틀' }), draw = () => row.replaceChildren(...Object.entries(F).map(([k, f]) => { const own = S.frames.includes(k); return h('button', { 'aria-pressed': String(S.frame === k), 'data-frame': k, 'aria-label': f.name + (own ? '' : ` 밥풀 ${f.price}개`), onclick: () => { if (!own) { if (!Store.pay(f.price)) return toast(`밥풀 ${f.price - S.rice}개만 더 모으면 됨`); S.frames.push(k); Snd.play('coin'); toast(`${f.name} 틀 샀음`); } else Snd.play('tap'); S.frame = k; Store.save(); draw(); make(); } }, h('span', { style: `background:${f.check ? `repeating-linear-gradient(90deg,${f.bg} 0 6px,#fff 6px 12px)` : f.bg}` }), own ? f.name : `밥풀 ${f.price}`); }));
    const go = (fn, ok, no) => async () => { if (!blob) return; try { await fn(blob, `등짝네컷-${Date.now() % 1e6}.png`); ok && toast(ok); } catch (e) { no && toast(no); } }; // 보내기는 그냥 닫아도 실패로 온다
    const does = [Device.save && btn('사진 저장', go(Device.save, '저장함. 단톡방에 올리기', Device.app ? '저장이 안 됨. 보내기로 해보기' : '사진을 꾹 눌러서 저장해도 돼요'), Device.send ? 'white' : 'hi', { id: 'btn-save' }), Device.send && btn('친구한테 보내기', go(Device.send), 'hi', { id: 'btn-send' })].filter(Boolean);
    draw(); make(); Snd.play('hit'); sheet([img, row, !Device.app && h('p.tiny', {}, Device.save ? '꾹 눌러서 저장해도 돼요' : '사진을 꾹 눌러서 저장'), does.length > 0 && h('div.row', {}, does)], { label: '등짝네컷', cls: 'mid', onclose: () => { if (url) setTimeout(() => URL.revokeObjectURL(url), 500); } });
  }

  /* ---- 꾸미기 ---- */
  function deco() {
    const S = Store.s, strip = $('strip'); go('deco', new Scenes.Deco(App)); scene.say(S.deco.length ? '거울 본다.' : '뭐 붙이게.', 'hm', 1.6);
    const ids = [...S.notes, ...Stickers.PACKS.flatMap(p => p.items)], own = ids.filter(Store.has), not = ids.filter(i => !Store.has(i));
    strip.replaceChildren(...own.map(id => { const cv = h('canvas'); Stickers.into(cv, id, 62, .4); return h('button', { 'data-st': id, 'aria-label': Stickers.nameOf(id) + ' 붙이기', onclick: () => scene.add?.(id) }, cv); }), ...not.slice(0, 12).map(id => { const cv = h('canvas', { style: 'filter:grayscale(1);opacity:.25' }); Stickers.into(cv, id, 62, .4); return h('button', { 'aria-label': Stickers.nameOf(id) + ' (없음)', onclick: () => { Snd.play('pop'); Shop.detail(Stickers.packOf[id]); } }, cv); })); strip.scrollLeft = 0; lay();
  }

  /* ---- 문방구, 스티커북 껍데기 ---- */
  App.page = (title, body, { coin = true } = {}) => {
    const p = $('page'), keep = p.dataset.t === title ? p.querySelector('.scroll')?.scrollTop || 0 : 0; p.dataset.t = title;
    p.replaceChildren(h('header', {}, h('button.ic', { icon: 'back', id: 'btn-back', 'aria-label': '뒤로', onclick: () => { Snd.play('drop'); p.dataset.t = ''; App.home(); } }), h('h1', {}, title), coin && h('span.coin.show', { 'aria-label': '밥풀' }, h('i', { icon: 'rice' }), h('b', { 'data-coin': 'rice' }, String(Store.s.rice)))), h('div.scroll', {}, body)); p.classList.add('on'); UI.ink(p); p.querySelector('.scroll').scrollTop = keep;
  };

  /* ---- 친구랑: 같은 반 되기 ----
     claude.ai에서는 학년과 반을 고르고, 앱과 웹 주소에서는 여섯 글자 반 암호가 같은 사람끼리 모인다. */
  const LINK = !!Device.link, where = () => LINK ? Store.s.klass : `c${Store.s.room[0]}-${Store.s.room[1]}`;
  function friends() { if (!Device.room) toast('친구랑 하기는 아직 준비 중'); else if (!Store.s.vow) Desk.vow(friends); else if (!Store.s.nick) naming(friends); else if (LINK && !Net.read(Store.s.klass)) klass(); else toLobby(); }
  function klass() {
    const to = code => { Store.s.klass = code; Store.save(true); toLobby(); }, inp = h('input', { id: 'klass', placeholder: '친구한테 받은 암호', 'aria-label': '친구한테 받은 암호', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go' });
    const ok = () => { const q = Net.read(inp.value); if (q) to(q); else toast(inp.value.trim() ? '암호는 여섯 글자. 다시 보기' : '받은 암호가 없으면 새 반 만들기'); }; inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) ok(); });
    sheet([h('h2', {}, '반 암호'), h('p.sub', {}, '암호가 같으면 같은 반'), inp, h('div.row', {}, btn('새 반 만들기', () => to(Net.make()), 'white', { id: 'btn-klass-new' }), btn('들어가기', ok, 'hi', { id: 'btn-klass-ok' }))], { label: '반 암호', cls: 'mid', top: true });
  }
  // 초대 링크로 들어온 사람. 처음이면 혼자 한 판 해보고 갈 수 있다
  let visit = false;
  function invited() {
    if (!Store.s.vow) return Desk.vow(invited); if (!Store.s.nick) return naming(invited); if (Store.s.games) return toLobby();
    sheet([h('h2', {}, '초대받았음'), h('p.sub', {}, '처음이면 혼자 한 판 해보고 가도 돼요. 1분이면 끝나요.'), h('div.row', {}, btn('바로 들어가기', toLobby, 'white', { id: 'btn-go-now' }), btn('연습 먼저', () => { visit = true; App.play(); }, 'hi', { id: 'btn-go-try' }))], { label: '초대받았음', cls: 'mid' });
  }
  /* 얼굴과 머리에 얹은 것(둘은 한 쌍): 몸은 전부 똑같은 판다라서, 같은 반에서는 저마다 다른 얼굴을 하고 다른 것을 하나씩 얹는다.
     먼저 들어온 사람부터 고른 것을 쓰고, 겹치면 남은 것 중 다음 것. 폰마다 따로 셈해도 같은 답이 나온다 */
  const HATS = Bao.HATS, free = (k, used) => { let i = Math.max(0, HATS.indexOf(k)); while (used.has(HATS[i]) && used.size < HATS.length) i = (i + 1) % HATS.length; used.add(HATS[i]); return HATS[i]; };
  let wear = ''; const mine = () => { if (!HATS.includes(Store.s.hat)) { Store.s.hat = pick(HATS); Store.save(true); } return wear ||= Store.s.hat; };
  App.hats = () => { const used = new Set(), at = p => +p.presence.j || 0; return new Map([...Net.list].sort((a, b) => at(a) - at(b) || (a.peer < b.peer ? -1 : 1)).map(p => [p.peer, free(p.sameTab ? mine() : p.presence.w, used)])); };
  App.swap = () => { const used = new Set(App.hats().values()); used.delete(mine()); let i = HATS.indexOf(wear); do i = (i + 1) % HATS.length; while (used.has(HATS[i])); wear = Store.s.hat = HATS[i]; Store.save(); Net.set({ w: wear }); }; // 교실에서 나를 톡: 남이 안 쓰는 다음 것
  const settle = () => { const me = Net.list.find(p => p.sameTab); if (!me) return; wear = App.hats().get(me.peer); if (me.presence.w !== wear) Net.set({ w: wear }); }; // 겹쳐서 바뀐 것은 이번 교실 동안 그대로 쓴다
  const hello = () => ({ v: 1, u: Store.uid(), n: Store.s.nick || '이따바오', w: mine(), c: Store.s.deco.slice(0, 6), b: null, h: null, m: null, lb: [] });
  function toLobby() {
    match = eng = null; visit = false; close(true); const same = Net.room && Net.name === where(); go('lobby', new Scenes.Lobby(App)); Snd.duck(false); Snd.bgm('home'); room(); if (same) { Net.set(hello()); scene.hear(Desk.seen()); } else enter(); crewUI();
  }
  const room = () => { $('btn-klass').querySelector('b').textContent = Store.s.klass; document.querySelectorAll('#lobby-top .step').forEach((e, i) => e.querySelector('b').textContent = Store.s.room[i] + (i ? '반' : '학년')); };
  function enter() { if (scene.on) { scene.on = {}; scene.seen = {}; scene.mine = []; } wear = ''; Net.enter(where(), hello()); Device.gate?.(Store.uid()).then(ok => { if (ok === false && (App.scr === 'lobby' || match)) { App.home(); Desk.barred(); } }); }
  let et = 0; document.querySelectorAll('#lobby-top .step').forEach((e, i) => e.querySelectorAll('button').forEach((q, d) => q.addEventListener('click', () => { const S = Store.s, n = i ? 20 : 6; S.room[i] = (S.room[i] - 1 + (d ? 1 : n - 1)) % n + 1; Snd.play('tap'); room(); Store.save(true); clearTimeout(et); et = setTimeout(() => { if (App.scr === 'lobby') enter(); }, 450); })));
  App.crew = () => {
    const S = Store.s, H = App.hats(), me = { peer: Net.me || 'me', me: true, nick: S.nick || '나', deco: S.deco, hat: mine(), j: 0 };
    const L = Desk.seen().map(p => ({ peer: p.peer, me: p.sameTab, nick: Store.nickOf(p.presence.n), deco: p.presence.c, hat: H.get(p.peer), busy: !!p.presence.b, j: +p.presence.j || 0 })).sort((a, b) => a.busy - b.busy || a.j - b.j || (a.peer < b.peer ? -1 : 1)); if (!L.some(q => q.me)) L.push(me);
    const four = L.slice(0, 4); if (!four.some(q => q.me)) four[3] = L.find(q => q.me); return four;
  };
  App.crewUI = crewUI; function crewUI() {
    if (App.scr !== 'lobby') return; const crew = App.crew(), n = crew.filter(q => !q.busy).length, more = Desk.seen().filter(p => !p.presence.b).length - 4, st = Net.state, [a, b] = Store.s.room, msg = $('lobby-msg');
    const cut = LINK && navigator.onLine === false; msg.textContent = cut && st !== 'in' ? '인터넷이 끊겼어요. 이어지면 바로 들어가요' : st === 'wait' || st === 'off' ? '교실 문 여는 중…' : st === 'slow' ? '문이 뻑뻑함. 조금만 더…' : st === 'no' ? (Device.stale ? '새 버전으로 바꿔야 친구랑 할 수 있어요. 혼자서는 바로 시작.' : LINK ? '지금은 친구랑 하기가 안 돼요. 혼자서는 바로 시작.' : '친구랑 하려면 “기여자”로 초대받아야 해요. 혼자서는 바로 시작.') : !Net.live ? '연결이 끊겨서 다시 잇는 중…' : n < 2 && crew.length > 1 ? '친구는 조회 중. 끝나면 여기로 와요' : n < 2 ? LINK ? '아직 나뿐. 친구를 부르거나 암호를 알려주기' : (Net.others[0] ? `아직 나뿐. 지금 ${Net.others[0][0].slice(1).replace('-', '학년 ')}반에 ${Net.others[0][1]}명 있음` : `아직 나뿐. 친구를 “기여자”로 초대하고 “${a}학년 ${b}반으로 와” 하기`) : more > 0 ? `${more}명은 다음 판에` : '친구를 톡 하면 붙고, 나를 톡 하면 얼굴이 바뀜';
    $('btn-start').textContent = n < 2 || !Net.live ? '혼자 시작' : `${n}명이서 시작`;
  }
  Net.on(() => { if (App.scr === 'lobby') { for (const p of Net.list) Desk.meet(p); settle(); scene.hear(Desk.seen()); crewUI(); } if (App.scr === 'lobby' || match) calls(); if (match) hearAll(); });

  // 시작 버튼을 누른 사람이 방장. 빈자리는 로봇
  function start() {
    const crew = App.crew().filter(q => !q.busy); if (crew.length < 2 || !Net.room || !Net.me || !Net.live) { if (Net.room) Net.set({ b: 1 }); App.play(); return; }
    const bots = mix([0, 1, 2, 3, 4, 5, 6]), seats = mix(crew).map(q => ({ p: q.peer, n: q.nick, w: q.hat, c: (Array.isArray(q.deco) ? q.deco : []).slice(0, 4) })); while (seats.length < 4) { const b = bots.pop(); seats.push({ b, n: Engine.BOTS[b].name, c: botDeco().slice(0, 2) }); }
    const H = { g: Math.random().toString(36).slice(2, 9), s: seats, o: botPool() }; Net.set({ h: H, b: H.g, lb: [] }); join(H, Net.me);
  }
  const heard = new Set();
  function calls() { // 누가 시작을 눌렀나
    for (const p of Desk.seen()) { const H = p.presence.h; if (p.sameTab || !H || typeof H.g !== 'string' || heard.has(H.g) || !Array.isArray(H.s) || H.s.length !== 4) continue;
      if (!H.s.some(q => q && q.p === Net.me)) { heard.add(H.g); continue; }
      if (match) { heard.add(H.g); if (eng.phase !== 'ready' || !(p.peer < match.host)) continue; } else if (App.scr !== 'lobby') continue; // 동시에 눌렀으면 한쪽으로 모은다
      join(H, p.peer); return; }
  }
  const veil = peer => Desk.hid(Net.list.find(p => p.peer === peer)), hush = (id, on) => on && id.startsWith('note:') ? 'merong' : id; // 다른 친구가 연 판에 차단한 사람이 같이 있으면 이름과 쓴 말을 가린다
  function join(H, host) {
    heard.add(H.g); const seats = H.s.map(q => { const b = clamp(Math.floor(+q.b) || 0, 0, 6), bot = !q.p, no = !bot && veil(String(q.p)); return { kind: bot ? 'bot' : q.p === Net.me ? 'me' : 'peer', peer: bot ? null : String(q.p), bot: b, name: bot ? Engine.BOTS[b].name : no ? '가린바오' : Store.nickOf(q.n), hat: bot ? '' : q.w, deco: (Array.isArray(q.c) ? q.c : []).slice(0, 6).filter(Array.isArray).map(k => [hush(Store.idOf(k[0]), no), clamp(+k[1] || 0, -120, 120), clamp(+k[2] || 0, -310, 20), +k[3] || 0]) }; }), me = seats.findIndex(s => s.kind === 'me'), used = new Set(); if (me < 0) return; for (const s of seats) if (s.kind !== 'bot') s.hat = free(s.hat, used);
    const pool = (Array.isArray(H.o) ? H.o : []).map(Store.idOf).slice(0, 12); match = { id: H.g, host, sent: 0, gone: {}, at: {} }; if (host !== Net.me) Net.set({ b: H.g, h: null, lb: [] });
    begin({ seats, me, host: host === Net.me, ease: 0, id: H.g, pool: pool.length ? pool : undefined }, false); toast(host === Net.me ? '조회 시작!' : `${seats.find(s => s.peer === host)?.name || '누가'}: 조회 시작!`);
  }
  // 내 상태는 1초에 15번, 남의 상태는 올 때마다
  function wire(now) { if (App.scr !== 'match' || !eng) return; if (now - match.sent > 66) { match.sent = now; Net.set({ m: eng.pack() }); } absent(now); }
  function hearAll() {
    if (App.scr !== 'match' || !eng) return;
    for (const p of Net.list) { if (p.sameTab) continue; const m = p.presence.m; if (!m || m.g !== match.id || match.at[p.peer] === m.t) continue; match.at[p.peer] = m.t; // 들은 소식을 또 들으면 시계가 뒤로 간다
      if (m.q && typeof m.q === 'object' && eng.me in m.q && eng.seats.some(s => s.peer === p.peer)) { match = null; toLobby(); toast('자리 비운 사이에 로봇이 대신 섰음'); return; }
      const seats = eng.seats.filter(s => s.peer === p.peer || (s.kind === 'bot' && p.peer === match.host)).map(s => s.i); if (!seats.length) continue; const no = Desk.hid(p); Desk.meet(p, (Array.isArray(m.e) ? m.e : []).map(e => e?.s)); eng.take({ ...m, from: p.peer, e: safe(m.e, no), q: hands(m.q, no) }, seats, p.peer === match.host); }
  }
  const hands = (q, no) => Object.fromEntries(Object.entries(q && typeof q === 'object' ? q : {}).slice(0, 4).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, [Array.isArray(v[0]) ? [clamp(+v[0][0] || 0, -300, 300), clamp(+v[0][1] || 0, -500, 200), hush(Store.idOf(v[0][2]), no), clamp(+v[0][3] || 0)] : 0, v[1], v[2], v[3]]]));
  const safe = (e, no) => (Array.isArray(e) ? e : []).filter(q => q && typeof q === 'object').map(q => q.k === 's' ? { ...q, s: hush(Store.idOf(q.s), no), x: clamp(+q.x || 0, -95, 95), y: clamp(+q.y || 0, -260, 0), r: clamp(+q.r || 0, -4, 4), z: [0, 1, 2].includes(q.z) ? q.z : 0 } : q);
  function absent(now) { // 나간 사람 자리는 로봇이, 방장이 나가면 남은 사람 중 하나가 이어받는다
    if (!Net.room || Net.live === false) return; const here = new Set(Net.list.filter(p => p.sameTab || (p.presence.b === match.id && Date.now() - p.updatedAt < 4000)).map(p => p.peer));
    for (const s of eng.seats) if (s.kind === 'peer') { if (here.has(s.peer)) { match.gone[s.peer] = 0; continue; } const t0 = match.gone[s.peer] ||= now; if (now - t0 < 3500) continue; const was = s.peer; eng.toBot(s.i); if (App.scr === 'match') toast(`${s.name} 조퇴. 로봇이 대신 섬`); if (was === match.host) { match.host = [Net.me, ...eng.seats.filter(q => q.kind === 'peer').map(q => q.peer)].sort()[0]; eng.host = match.host === Net.me; } }
  }

  /* ---- 단추 ---- */
  const on = (id, fn, snd = 'tap') => $(id).addEventListener('click', e => { if (snd) Snd.play(snd); fn(e); });
  on('btn-play', () => App.play()); on('btn-friends', friends); on('btn-deco', deco); on('btn-book', () => Shop.book(), 'pop'); on('btn-shop', () => Shop.store(), 'pop');
  on('btn-flip', () => scene.flip?.(), null); on('btn-name', () => naming()); on('btn-exit', leave, 'drop'); on('btn-deco-done', () => { Store.save(); App.home(); if (Store.s.deco.length) scene.say('어때. 칭찬은 지금.', 'smug', 1.8); }); on('btn-start', start);
  on('coin-rice', () => toast('밥풀: 놀면 생김. 마트 팩, 쪽지, 사진 틀이랑 바꿈')); on('btn-set', () => Desk.settings()); on('btn-roster', () => Desk.roster()); on('btn-sound', () => { const S = Store.s, v = S.snd; S.snd = v === 1 ? (Device.canBuzz ? 2 : 0) : v === 2 && Device.canBuzz ? 0 : 1; Store.save(true); sound(); if (S.snd === 2) Snd.play('chill'); if (Device.canBuzz) toast(['소리, 진동 다 끔', '소리 켬', '진동만 켬'][S.snd]); }, null);
  $('btn-look').addEventListener('pointerdown', e => { e.preventDefault(); if (App.scr === 'match' && !UI.open) scene.look(); }); $('btn-look').addEventListener('click', e => { if (e.detail === 0 && App.scr === 'match') scene.look(); });
  if (LINK) { document.querySelectorAll('#lobby-top .step').forEach(e => e.remove()); $('btn-klass').hidden = false; on('btn-klass', klass); on('btn-invite', () => Device.invite(Store.s.klass).then(r => { if (r === 'copied') toast('초대장 복사함. 단톡방에 붙여넣기'); }, e => { if (e?.name === 'NotAllowedError') toast('복사가 안 됨. 암호를 직접 알려주기'); })); addEventListener('offline', crewUI); addEventListener('online', crewUI); }
  $('btn-exit').innerHTML = UI.ICON.close; $('btn-set').innerHTML = UI.ICON.menu; $('btn-flip').prepend(h('i', { icon: 'turn' }));

  /* ---- 켜기 ---- */
  async function boot(prev) {
    await Store.restore(); if (prev?.s) Store.s = prev.s; window.claude?.hot?.snapshot?.(() => ({ s: Store.s }));
    const txt = '가나다등에뭐붙었어바오?!…', want = [['700 40px Gaegu', txt], ['40px "Black Han Sans"', txt], ['40px Jua', txt]].map(([f, t]) => document.fonts.load(f, t)); const all = Promise.allSettled(want);
    await Promise.race([all, new Promise(r => setTimeout(r, 2600))]); Stickers.reset(); let ready = false; all.then(() => { if (ready) { Stickers.reset(); tabs(); } }); document.fonts.addEventListener?.('loadingdone', () => { Stickers.reset(); if (App.scr === 'home') tabs(); });
    const S = Store.s; if (S.last && Date.now() - S.last > 36e5 && S.back.length < 8) for (let i = 0; i < 2; i++) S.back.push({ id: pick(botPool()), x: Math.round(rnd(-50, 50)), y: Math.round(rnd(-98, -36)), r: +rnd(-.35, .35).toFixed(2), by: pick(Engine.BOTS).name }); // 자리 비운 사이에 붙은 것
    S.last = Date.now(); $('btn-friends').querySelector('small').textContent = Device.room ? '같은 반 되기' : '준비 중'; sound(); size(); App.home(); ready = true; $('gaegu-all')?.setAttribute('media', 'all'); /* 직접 쓰는 글자용 전체 글꼴은 나중에 */ new ResizeObserver(size).observe(app); requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
    Store.on((s, remote) => { if (remote) { coins(); sound(); if (App.scr === 'home') { App.homeUI(); tabs(); } Shop.refresh(); } }); Store.link(); if (window.claude?.use) claude.use('downloads').then(d => { if (d) Device.save = (blob, name) => d.save({ filename: name, data: blob }); }).catch(() => {});
    const T = Device.till; if (T) { T.on(k => Shop.arrive(k)); T.load().then(() => Shop.refresh(), () => {}); T.owned().then(k => Shop.arrive(k), () => {}); } // 산 물건 확인: 폰을 바꿨으면 여기서 저절로 되찾는다
    const q = LINK && Net.read(Device.called); if (q) { S.klass = q; Store.save(true); invited(); } Device.ready?.();
  }
  if (window.claude?.hot?.ready) claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
})();
