/* 휴대폰 기능 ------------------------------------------------------------
   진동, 사진 저장, 보내기처럼 폰마다 다른 것들. 게임은 여기 있는 것만 부른다.
   앱으로 깔면 앱 껍데기(native.js)가 진짜 폰 기능으로 바꿔 끼운다. null이면 이 폰에서는 안 되는 것.
------------------------------------------------------------------------ */
(function () {
  const touch = window.matchMedia?.('(pointer: coarse)').matches, alone = (() => { try { return window.top === window; } catch (e) { return false; } })();
  const Device = {
    app: false, os: null,                            // 앱으로 깔린 버전인가 / 앱이면 'ios'나 'android'
    link: null,                                      // 우리 친구 서버로 잇는 길(room.js). 있으면 반을 암호로 고른다
    get room() { return !!(this.link || window.claude?.use); }, // 친구랑 같이 할 수 있나
    invite: null, called: '',                        // 초대장 보내기(글) → 복사했으면 'copied' / 초대 링크로 들어왔으면 그 암호
    canBuzz: !!navigator.vibrate && !!touch,
    buzz(ms) { try { navigator.vibrate?.(ms); } catch (e) { /* 진동 없는 폰 */ } }, // (길이, 소리 이름)
    save: null, send: null,                          // (사진, 파일 이름)
    keep: null, kept: null,                          // 세이브를 폰 안쪽에 한 벌 더 / 꺼내기
    ready: null,                                     // 첫 화면이 준비됨
    till: null, stores: null,                        // 계산대(모양은 till.js 참고). null이면 여기서는 못 산다 / 앱을 받는 주소 { ios, android }
    papers: false,                                   // 약관, 방침, 문의 페이지가 옆에 있나
    report: null, gate: null, stale: false,          // 신고 보내기 / 친구랑 하기가 막힌 번호인지 물어보기(막혔으면 false) / 너무 옛 버전이라 친구랑 못 하나
  };
  // 그냥 웹 주소로 열었을 때
  if (alone && !Device.room) {
    Device.save = async (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    const file = (blob, name) => new File([blob], name, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file(new Blob(['x']), 'a.png')] })) Device.send = (blob, name) => navigator.share({ files: [file(blob, name)] }); } catch (e) { /* 보내기 없는 브라우저 */ }
  }
  window.Device = Device;
})();
