/* 웹 주소로 열었을 때: 홈 화면에 깔면 앱처럼 열리고, 인터넷 없이도 켜진다 */
if (!window.Capacitor?.isNativePlatform?.()) {
  if ('serviceWorker' in navigator && window.isSecureContext) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* 깔기 안내. 한 판 해 보고 집에 온 사람에게 딱 한 번만 */
  const { h, sheet, btn, close } = UI, ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), droid = /Android/.test(ua), inside = /KAKAOTALK|NAVER\(|Instagram|FBA[NV]|\bLine\//i.test(ua);
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  const guide = () => {
    const S = Store.s; if (S.seen.install || !(S.seen.peel ? S.games : S.games > 1) || !(ios || droid) || navigator.standalone || matchMedia('(display-mode: standalone)').matches) return;
    S.seen.install = 1; Store.save(true); const app = ios ? Device.stores?.ios : Device.stores?.android; // 스토어에 앱이 있으면 그쪽으로
    if (app) return sheet([h('h2', {}, '앱으로 하기'), h('p.sub', { style: 'text-wrap:balance' }, '앱에서는 스티커 팩도 살 수 있고, 모은 게 안 지워져요.'), h('div.row', {}, btn('나중에', () => close()), btn('앱 받기', () => { close(true); window.open(app, '_blank'); }, 'hi', { id: 'btn-app' }))], { label: '앱으로 하기', cls: 'mid' });
    const how = inside ? [ios ? '공유 버튼에서 Safari로 열기' : '⋮ 에서 다른 브라우저로 열기', '거기서 ‘홈 화면에 추가’'] : ios ? ['··· 이나 공유 버튼 누르기', '‘홈 화면에 추가’ 고르기'] : ['브라우저 메뉴 누르기', '‘홈 화면에 추가’ 고르기'];
    sheet([h('h2', {}, '홈 화면에 깔기'), h('p.sub', { style: 'text-wrap:balance' }, '앱처럼 바로 열려요. 안 깔면 오래 쉬었을 때 모은 스티커가 지워질 수 있어요.'), ...(ask ? [] : how.map((t, i) => h('p', { style: 'font-size:22px' }, `${i + 1}. ${t}`))), (ios || inside) && h('p.tiny', {}, '깔면 처음부터 시작해요. 일찍 깔수록 이득'),
      h('div.row', {}, ask ? [btn('나중에', () => close()), btn('깔기', () => { close(true); ask.prompt(); ask = null; }, 'hi', { id: 'btn-install' })] : btn('알겠음', () => close(), 'hi'))], { label: '홈 화면에 깔기', cls: 'mid' });
  };
  const home = App.home; App.home = (...a) => { home(...a); setTimeout(() => { if (App.scr === 'home' && !UI.open) guide(); }, 1500); };
}
