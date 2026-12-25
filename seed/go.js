// 링크의 x를 앱으로 넘긴다. 저장하는 것도, 어디로 보내는 것도 없다.
(function () {
  var x = (new URLSearchParams(location.search).get('x') || '').match(/^[\w-]{4,40}$/), code = x ? x[0] : '';
  var ua = navigator.userAgent, android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // 어느 링크가 사람을 데려오는지는 플레이 콘솔이 utm 꼬리표로 세어 준다. 우리가 따로 재지 않는다.
  var utm = 'utm_source=friend&utm_campaign=' + (!code ? 'home' : (/(day|room)\.html/.exec(location.pathname) || [])[1] || 'dare');
  var play = 'https://play.google.com/store/apps/details?id=com.ados.onemoreseed&' + utm + (code ? '&referrer=' + encodeURIComponent(utm + '&x=' + code) : '');
  var on = function (id, href) {
    var a = document.getElementById(id);
    if (!a) return;
    a.hidden = !href;
    if (href) a.href = href;
  };
  // 앱이 없으면 플레이로 간다. 거기서 받아 처음 켜면 같은 판이 바로 열린다(services/links.dart cameWith).
  on('go', !code ? '' : android
    ? 'intent://open?x=' + code + '#Intent;scheme=onemoreseed;package=com.ados.onemoreseed;S.browser_fallback_url=' + encodeURIComponent(play) + ';end'
    : ios ? 'onemoreseed://open?x=' + code : '');
  on('play', ios ? '' : play);
  if (android) on('apple', '');
  document.body.className = android ? 'android' : ios ? 'ios' : 'desk';
  // 아이폰은 앱이 없으면 눌러도 아무 일이 없거나 오류 창만 뜬다. 조금 있어도 이 쪽이 그대로 보이면, 또는 앱을 받으러 갔으면
  // 돌아와서 무엇을 누를지 크게 적어 둔다. 스토어에서 바로 켜면 보낸 판은 안 열린다.
  if (ios) {
    var lost = function () { document.body.className = 'ios lost'; };
    document.getElementById('go').onclick = function () { setTimeout(function () { if (!document.hidden) lost(); }, 1500); };
    document.getElementById('apple').onclick = lost;
  }
})();
