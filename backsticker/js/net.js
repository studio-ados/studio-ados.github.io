/* 친구와 같이 하기 --------------------------------------------------------
   전부 '내 지금 상태'만 보내는 방식이라 중간에 끊겨도 다시 이어진다. 길은 두 가지:
   - claude.ai: 페이지를 열어둔 사람들이 한 방에 있고, "3학년 2반" 이름표(r)가 같은 사람끼리 모인다.
   - 앱과 웹 주소: 반마다 채널이 따로 있고(hub.go), 여섯 글자 반 암호를 아는 사람끼리 모인다.
------------------------------------------------------------------------ */
(function () {
  const Net = { state: 'off', room: null, name: '', me: null, list: [], others: [], live: true, fns: [], on(f) { this.fns.push(f); } };
  const tell = () => Net.fns.forEach(f => f(Net)); let asked = null, hub = null, heard = false, slow = 0, mine = {};

  // 이 화면에서 연결이 되는지는 한 번만 물어본다
  const open = () => asked ||= (async () => { try { return Device.link ? await Device.link() : window.claude?.use ? await claude.use('room') : null; } catch (e) { return null; } })();
  function sort(peers) {
    const all = peers.filter(p => p.kind !== 'agent' && p.presence && p.presence.v === 1 && typeof p.presence.r === 'string'); Net.me = peers.find(p => p.sameTab)?.peer || Net.me;
    Net.list = all.filter(p => p.presence.r === Net.name); const n = {}; for (const p of all) if (p.presence.r !== Net.name) n[p.presence.r] = (n[p.presence.r] || 0) + 1; Net.others = Object.entries(n).filter(([k]) => /^c[1-6]-([1-9]|1\d|20)$/.test(k)).sort((a, b) => b[1] - a[1]);
  }
  const ready = () => { if (Net.state === 'off' || Net.state === 'no' || !hub.connected()) return; Net.room = hub; if (Net.state !== 'in') { Net.state = 'in'; clearTimeout(slow); hub.presence(mine).catch(() => {}); } };

  // off 아직 / wait 연결 중 / slow 오래 걸리는 중 / in 들어옴 / no 이 화면에서는 안 됨
  Net.enter = async (name, hello) => {
    const moved = Net.name !== name; Net.name = name; mine = { ...hello, r: name, j: Date.now() };
    if (Net.state === 'in' && !(hub.go && moved)) { hub.presence(mine).catch(() => {}); sort(hub.peers()); tell(); return; }
    Net.state = 'wait'; Net.room = null; Net.list = []; tell(); clearTimeout(slow); slow = setTimeout(() => { if (Net.state === 'wait') { Net.state = 'slow'; tell(); } }, 8000);
    hub = await open(); if (Net.state === 'off') return; if (!hub) { Net.state = 'no'; clearTimeout(slow); tell(); return; }
    if (!heard) {
      heard = true; const lost = () => { Net.state = Net.state === 'off' ? 'off' : 'no'; Net.room = null; Net.list = []; heard = false; tell(); };
      hub.onPeers(ch => { sort(ch.peers); if (Net.state !== 'off') { ready(); tell(); } }, lost); hub.onConnection(ok => { Net.live = ok; if (Net.state !== 'off') { ready(); tell(); } }, () => {});
    }
    hub.go?.(name); ready(); tell();
  };
  Net.leave = () => { if (Net.room) Net.room.presence(Object.fromEntries(Object.keys(mine).concat('m', 'h', 'b', 'lb').map(k => [k, null]))).catch(() => {}); hub?.go?.(''); clearTimeout(slow); Net.room = null; Net.list = []; Net.name = ''; Net.state = 'off'; tell(); };
  Net.set = patch => { if (!Net.room) return; mine = { ...mine, ...patch }; Net.room.presence(patch).catch(() => {}); };

  /* ---- 반 암호 ----
     헷갈리는 0 O 1 I L U와 모음은 뺐다. 손글씨에서 비슷한 숫자(2 5 6 8)로 쳐도, 한글 자판으로 쳐도 알아듣는다. */
  const ABC = '3479BCDFGHJKMNPQRSTVWXZ', LOOK = { 2: 'Z', 5: 'S', 6: 'G', 8: 'B' };
  const CHO = 'r R s e E f a q Q t T d w W c z x v g'.split(' '), JUNG = 'k o i O j p u P h hk ho hl y n nj np nl b m ml l'.split(' '), JONG = ' r R rt s sw sg e f fr fa fq ft fx fv fg a q qt t T d w c z x v g'.split(' '), JAMO = 'r R rt s sw sg e E f fr fa fq ft fx fv fg a q Q qt t T d w W c z x v g'.split(' ').concat(JUNG);
  const keys = t => t.replace(/[가-힣]/g, c => { const n = c.charCodeAt(0) - 0xac00; return CHO[Math.floor(n / 588)] + JUNG[Math.floor(n % 588 / 28)] + JONG[n % 28]; }).replace(/[ㄱ-ㅣ]/g, c => JAMO[c.charCodeAt(0) - 0x3131]);
  Net.make = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), n => ABC[n % ABC.length]).join('');
  // 암호만 쳐도 되고, 받은 초대장을 통째로 붙여넣어도 된다. 암호가 없으면 ''
  Net.read = text => {
    const t = String(text ?? ''), hit = /[?&]r=([0-9a-z]{6})(?![0-9a-z])/i.exec(t) || /암호\s*:?\s*([0-9a-z]{6})(?![0-9a-z])/i.exec(t), q = (hit ? hit[1] : keys(t).replace(/[\s-]/g, '')).toUpperCase().replace(/[2568]/g, d => LOOK[d]);
    return q.length === 6 && [...q].every(c => ABC.includes(c)) ? q : '';
  };
  window.Net = Net;
})();
