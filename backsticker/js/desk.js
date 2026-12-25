/* 교탁 ------------------------------------------------------------------
   설정 / 친구랑 하기 전 약속 / 우리 반 명단에서 신고와 차단 / 약관 같은 종이 펼치기
------------------------------------------------------------------------ */
(function () {
  const { h, btn, sheet, close, toast, fit } = UI, mid = { cls: 'mid' };

  /* ---- 누가 누구 ----
     사람마다 뜻 없는 번호(u)가 하나씩 있다. 이름을 바꾸거나 다시 들어와도 차단이 풀리지 않게. 번호를 안 보내는 사람은 이번 접속 번호로 대신한다 */
  const key = p => /^[a-z0-9]{12}$/.test(p?.presence?.u) ? p.presence.u : String(p?.peer ?? ''), hid = p => !!p && !p.sameTab && Store.muted(key(p)), seen = () => Net.list.filter(p => !hid(p)); // 차단한 사람은 뺀 우리 반
  const met = new Map(), list = a => Array.isArray(a) ? a : []; // 켜고 나서 만난 친구. 신고할 때 무슨 말을 썼는지도 같이 보낸다
  const said = (q, id) => { if (typeof id !== 'string' || !id.startsWith('note:') || Store.idOf(id) !== id) return; const t = Store.tidy(id.slice(5).split('|')[0], 8); if (t && !q.said.includes(t)) q.said = [...q.said, t].slice(-5); };
  function meet(p, ids = []) {
    if (!p || p.sameTab) return; const k = key(p), q = met.get(k) || { k, said: [] }; q.raw = Store.tidy(p.presence.n, 6); q.n = Store.nickOf(p.presence.n); q.t = Date.now();
    for (const id of [...list(p.presence.c).map(d => d?.[0]), ...list(p.presence.lb).map(e => e?.[2]), ...ids]) said(q, id); met.set(k, q); if (met.size > 40) met.delete(met.keys().next().value);
  }

  /* ---- 우리 반 명단 ---- */
  function block(q) { Store.mute(q.k, q.n); App.crewUI(); }
  function roster() {
    const here = new Set(Net.list.filter(p => !p.sameTab).map(key)), all = [...met.values()].filter(q => !Store.muted(q.k)).sort((a, b) => here.has(b.k) - here.has(a.k) || b.t - a.t).slice(0, 12);
    const on = App.hats(), face = q => { const cv = h('canvas'), c = fit(cv, 36, 36), p = Net.list.find(p => !p.sameTab && key(p) === q.k); c.translate(18, 24); Bao.icon(c, 32, { face: 'idle', mark: 'none', lw: 1.5, wear: p && on.get(p.peer) }); return cv; };
    sheet([h('h2', {}, '우리 반 명단'), all.length ? h('div.list', {}, all.map(q => h('div.mate', { 'data-k': q.k }, face(q), h('span', {}, q.n, !here.has(q.k) && h('small', {}, '나감')), btn('차단', () => { block(q); roster(); toast('차단함. 설정에서 풀 수 있어요'); }), Device.report && btn('신고', () => report(q))))) : h('p.sub', {}, '아직 만난 친구가 없어요.'),
      h('p.tiny', { style: 'text-wrap:balance' }, `차단하면 그 친구가 안 보이고, 그 친구가 시작한 조회에도 안 들어가요.${Device.link ? ' 새 반을 만들면 따라올 수도 없어요.' : ''}`)], { label: '우리 반 명단', ...mid });
  }
  const WHY = ['욕이나 불쾌한 말', '개인정보를 적음', '그만하라는데 계속함', '그 밖에'];
  function report(q) {
    const send = async why => {
      close(true); block(q); let ok = false; try { ok = await Device.report({ who: q.k, by: Store.uid(), nick: q.raw || q.n, said: q.said, why }); } catch (e) { /* 인터넷이 끊김 */ } if (ok) return toast('신고했어요. 그 친구는 이제 안 보여요');
      sheet([h('h2', {}, '신고가 안 보내짐'), h('p.sub', {}, '그 친구는 차단해 뒀어요. 인터넷을 확인하고 다시 보내거나, 문의하기로 알려 주세요.'), h('div.row', {}, btn('문의하기', () => paper('support')), btn('다시 보내기', () => send(why), 'hi', { id: 'btn-report-again' }))], { label: '신고 실패', ...mid });
    };
    sheet([h('h2', {}, `${q.n} 신고`), h('p.sub', {}, '이유를 누르면 신고가 가고, 바로 차단돼요.'), h('div.list', {}, WHY.map((t, i) => btn(t, () => send(i + 1), 'white', { 'data-why': i + 1 }))), h('p.tiny', {}, '그 친구의 이름과 쪽지에 쓴 말이 함께 가요. 90일 뒤에 지워요.')], { label: '신고하기', ...mid });
  }
  function muted() {
    const M = Store.s.mute; sheet([h('h2', {}, '차단한 친구'), M.length ? h('div.list', {}, [...M].reverse().map(q => h('div.mate', {}, h('span', {}, q.n || '무슨바오'), btn('풀기', () => { Store.unmute(q.k); muted(); toast('풀어줌'); })))) : h('p.sub', {}, '차단한 친구가 없어요. 평화로움.')], { label: '차단한 친구', ...mid });
  }

  /* ---- 약속 ---- 친구랑 하기 전에 한 번. 동의해야 들어갈 수 있다 */
  function vow(then) {
    if (Store.s.vow) return then(); const link = (t, f) => h('button.link', { onclick: () => { Snd.play('tap'); paper(f); } }, t);
    sheet([h('h2', {}, '친구랑 하기 전에 약속'), h('ol.vow', {}, ['욕이나 개인정보 안 적기', '그만하라고 하면 그만하기', '어기면 신고되고, 친구랑 하기가 막힘'].map(t => h('li', {}, t))), Device.papers && h('p.tiny', {}, '약속하면 이용약관에 동의하는 거예요.', h('br'), link('이용약관', 'terms'), ' ', link('개인정보 처리방침', 'privacy')),
      h('div.row', {}, btn('안 할래', () => close()), btn('약속함', () => { Store.s.vow = Date.now(); Store.save(true); close(true); then(); }, 'hi', { id: 'btn-vow' }))], { label: '약속', ...mid });
  }
  // 신고가 여러 번 들어와서 잠긴 사람
  const barred = () => sheet([h('h2', {}, '친구랑 하기가 잠겼어요'), h('p.sub', {}, '신고가 여러 번 들어와서 잠깐 쉬는 중이에요. 혼자 하기는 그대로 돼요. 잘못된 것 같으면 알려 주세요.'), h('div.row', {}, Device.papers && btn('문의하기', () => paper('support')), btn('알겠음', () => close(), 'hi'))], { label: '잠김', ...mid });

  /* ---- 설정 ---- */
  const ver = (document.querySelector('meta[name="version"]')?.content || '').split('-')[1] || '시제품';
  function settings() {
    const S = Store.s, row = (t, f, end = '') => h('button.item', { 'data-ink': 'white', onclick: () => { Snd.play('tap'); f(); } }, h('b', {}, t), h('span.end', {}, end || h('i', { icon: 'next' }))), P = Device.papers;
    sheet([h('h2', {}, '설정'), h('div.list', {}, Device.till && !Device.till.fake && row('구매 복원', () => Shop.restore()), row('차단한 친구', muted, S.mute.length ? `${S.mute.length}명` : '없음'), P && [row('문의하기', () => paper('support')), row('이용약관', () => paper('terms')), row('개인정보 처리방침', () => paper('privacy')), row('오픈소스', () => paper('licenses'))]),
      h('p.tiny', {}, `버전 ${ver}`, S.u && h('span', { style: 'user-select:text;-webkit-user-select:text' }, ` · 내 번호 ${S.u}`))], { label: '설정', ...mid });
  }

  /* ---- 종이 ---- 약관, 방침, 문의, 오픈소스. 앱 안에 들어 있는 페이지를 그대로 펼친다 */
  const NAME = { terms: '이용약관', privacy: '개인정보 처리방침', support: '문의하기', licenses: '오픈소스' };
  async function paper(f) {
    let body; try { const r = await fetch(f + '.html'); if (!r.ok) throw r.status; body = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('#ko'); } catch (e) { return toast('지금은 못 펼쳐요. 이따 다시 해보기'); }
    if (!body || !['home', 'result', 'lobby'].includes(App.scr)) return; close(true); body.querySelector('h1')?.remove(); if (Device.os) body.querySelectorAll('[data-os]').forEach(q => q.dataset.os !== Device.os && q.remove()); /* 다른 폰 이야기는 뺀다(애플 심사 지침 2.3.10) */ body.querySelectorAll('a[href]').forEach(a => { const u = a.getAttribute('href'), k = u.replace(/\.html.*$/, ''); if (NAME[k]) { a.addEventListener('click', e => { e.preventDefault(); paper(k); }); } else if (/^https:/.test(u)) a.target = '_blank'; });
    App.page(NAME[f], h('article.paper', { 'data-paper': f }, [...body.childNodes]), { coin: false }); document.querySelector('#page .scroll').scrollTop = 0;
  }
  window.Desk = { key, hid, seen, meet, met, block, roster, report, muted, vow, barred, settings, paper };
})();
