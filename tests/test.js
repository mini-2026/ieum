// 실행: NODE_PATH=$(npm root -g) node tests/test.js [스크린샷 폴더]
// 번역·음성·카메라는 흉내. 실제 번역 품질과 폰 동작은 확인하지 않음
const { open } = require('./harness.js');
const OUT = process.argv[2]; let bad = 0, n = 0;
const ok = (name, c, info) => { n++; if (!c) { bad++; console.log('❗', name, info === undefined ? '' : JSON.stringify(info)); } };
const w = (a, ms) => a.page.waitForTimeout(ms || 400);
const click = async (a, sel, text) => { await a.page.locator(sel, text ? { hasText: text } : {}).first().click({ timeout: 3000 }); await w(a, 300); };
const tool = async (a, name) => { await click(a, '#sits button', '도구'); await click(a, '#phrases button', name); };
const menu = async (a, rows) => { // 메뉴 사진 한 장: [이름, 가격] 칸
  await a.page.evaluate((rs) => { M.menu = rs.flatMap((r, i) => r.map((t, j) => ({ t, b: [60 + j * 300, 60 + i * 60, 260 + j * 300, 90 + i * 60] }))); }, rows);
  await click(a, '#btnSee'); await click(a, '#sheet button', '앨범'); await w(a, 900);
  return a.page.evaluate(() => { const it = JSON.parse(localStorage.getItem('ieum.items') || '[]').pop(); return it && { cur: it.cur, l: it.lines.map((l) => [l.o, l.p]) }; });
};
const end = async (a, name) => { ok(name + ' 오류 없음', !a.page.errors.filter((e) => !/ERR_FAILED/.test(e)).length, a.page.errors); await a.browser.close(); };
const T = {
  async 위급() {
    let a = await open({ country: 'FR' }); await a.page.evaluate(() => { M.fail.translateMany = 'hang'; });
    await click(a, '#themBtn'); await click(a, '#sheet button', '프랑스어'); await click(a, '#tSos');
    ok('프랑스어로 바로', /Au secours/.test(await a.text('#big')), await a.text('#big')); if (OUT) await a.shot(OUT + '/sos.png');
    await click(a, '.sos-b', '경찰'); ok('읽는 말', (await a.calls()).some((c) => c[0] === 'speak' && /police/.test(c[2]) && c[3] === 'fr-FR')); await end(a, '위급');
    a = await open({ country: 'KR', tz: 'Asia/Tokyo' }); await click(a, '#tSos'); let t = await a.text('#big');
    ok('도쿄에서 일본 번호', /110/.test(t) && /助けて|警察/.test(t + '') , t); await click(a, '.sos-kr'); ok('한국 번호도', /112[\s\S]*119/.test(await a.text('.sos-nums'))); await end(a, '위급2');
    a = await open({ country: 'JP', tz: 'Asia/Seoul' }); await click(a, '#tSos'); ok('로밍 나라 우선', /110/.test(await a.text('.sos-nums'))); await end(a, '위급3');
    a = await open({ country: 'KR' }); await click(a, '#tSos'); ok('한국에서는 한국', /112/.test(await a.text('.sos-nums')) && !(await a.page.locator('.sos-kr').count()));
    await end(a, '위급4');
  },
  async 가격() {
    const a = await open({});
    let r = await menu(a, [['Aセット 2', '980円'], ['Burger', '$8'], ['Combo 2 3']]); ok('세트 2 + 980円', r.l[0][1] === 980, r);
    r = await menu(a, [['Burger', '$8'], ['Combo 3', '12.99'], ['Steak US$45'], ['$9 Toast']]); ok('달러', JSON.stringify(r.l.map((x) => x[1])) === '[8,12.99,45,9]' && r.cur === 'USD', r);
    r = await menu(a, [['Kaffee', '3,50 €', '4,50 €'], ['Menü 1', '9,90'], ['Suite', '1.234,50 €']]); ok('유로 두 가격', r.cur === 'EUR' && JSON.stringify(r.l.map((x) => x[1])) === '[3.5,4.5,9.9,1234.5]', r);
    r = await menu(a, [['Combo 2', '120.000đ'], ['Phở', '45k'], ['Cà phê', '35.000']]); ok('동', r.cur === 'VND' && JSON.stringify(r.l.map((x) => x[1])) === '[120000,45000,35000]', r);
    r = await menu(a, [['ラーメン', '850円(税込)'], ['元祖カレー', '900']]); ok('엔 세금', r.cur === 'JPY' && r.l[0][1] === 850 && r.l[1][1] === 900, r);
    r = await menu(a, [['District 1'], ['Open 09:00 - 22:00'], ['Paper A4'], ['Exit 3']]); ok('가격 아님', r.l.every((x) => x[1] == null), r);
    r = await menu(a, [['Coffee', '4.00'], ['Plat du jour', '1 200 €']]); ok('공백 천 단위', r.l[1][1] === 1200, r);
    await click(a, '.card.see:last-child .act-b', '주문하기'); ok('null 없음', !/null/.test(await a.text('#sheet'))); await a.back(); await end(a, '가격');
    const b = await open({ country: 'SG' }); r = await menu(b, [['Set', 'US$12'], ['Tea', 'US$3']]); ok('싱가포르 US$', r.cur === 'USD', r); r = await menu(b, [['Set', 'S$12']]); ok('S$', r.cur === 'SGD', r); await end(b, '가격2');
  },
  async 저장() {
    const a = await open({}); await a.page.evaluate(() => { M.fail.translate = 'hang'; });
    await a.page.fill('#txt', '번역 중에 닫힌 글'); await click(a, '#sendBtn'); await a.page.reload(); await w(a, 600);
    ok('번역 중 닫아도 남음', /번역 중에 닫힌 글/.test(await a.text('#feedList')), await a.text('#feedList'));
    await click(a, '.act-b', '다시 번역'); await w(a, 500); ok('다시 번역', /\[en\] 번역 중에 닫힌 글/.test(await a.text('#feedList')));
    await click(a, '.act-b', '고치기'); await a.page.fill('#sheet textarea', '고친 글'); if (OUT) await a.shot(OUT + '/edit.png'); await click(a, '#sheet button', '다시 번역'); await w(a);
    let t = await a.text('#feedList'); ok('고치기', /\[en\] 고친 글/.test(t) && !/닫힌/.test(t), t);
    await a.page.fill('#fQ', '없는말'); await a.page.fill('#txt', '새 글'); await click(a, '#sendBtn'); await w(a); ok('찾기 켠 채 번역', /새 글/.test(await a.text('#feedList')));
    await a.page.evaluate(() => { M.openText = JSON.stringify({ app: '이음', repo: 'mini-2026/ieum', version: '2.0.10', ls: { 'ieum.theme': '"light"', 'ieum.thLight': 'true' } }); AppInfo.open(); }); await w(a);
    await a.page.evaluate(() => { [...document.querySelectorAll('*')].map((e) => e.shadowRoot).filter(Boolean).forEach((r) => { const b = r.querySelector('[data-bk=open]'); if (b) b.click(); }); }); await w(a, 500);
    const info = () => a.page.evaluate(() => [...document.querySelectorAll('*')].map((e) => e.shadowRoot).filter(Boolean).map((r) => r.textContent).join(' '));
    ok('빈 백업 막기', /비어 있거나/.test(await info()));
    await a.page.evaluate(() => { M.openText = JSON.stringify({ app: '이음', repo: 'mini-2026/ieum', version: '2.0.10', ls: { 'ieum.items': JSON.stringify([{ id: 1, kind: 'speak', src: 'ko', dst: 'en', orig: '백업글', trans: 'b', status: 'done' }]) } }); [...document.querySelectorAll('*')].map((e) => e.shadowRoot).filter(Boolean).forEach((r) => { const b = r.querySelector('[data-bk=open]'); if (b) b.click(); }); }); await w(a, 500);
    ok('백업 개수 안내', /기록 2개가 백업 기록 1개로/.test(await info()), (await info()).slice(-900, -500));
    await a.page.evaluate(() => { [...document.querySelectorAll('*')].map((e) => e.shadowRoot).filter(Boolean).forEach((r) => { const b = r.querySelector('[data-bk=apply]'); if (b) b.click(); }); }); await w(a, 1800);
    ok('백업 불러오기', /백업글/.test(await a.text('#feedList'))); await end(a, '저장');
    const items = [...Array(100)].map((_, i) => ({ id: i + 1, kind: 'speak', src: 'ko', dst: 'en', orig: '글' + i, trans: 't' + i, status: 'done', star: i === 0 }));
    const b = await open({ ls: { 'ieum.items': items } }); await click(b, '#btnSet'); await click(b, '#sheet button', '60개'); ok('지우기 전에 묻기', /39개가 지워져요/.test(await b.text('#sheet')), await b.text('#sheet'));
    await click(b, '#sheet button', '돌아가기'); ok('그대로', await b.page.evaluate(() => JSON.parse(localStorage['ieum.items']).length) === 100); await end(b, '보관');
  },
  async 내문장() {
    const items = [...Array(40)].map((_, i) => ({ id: i + 1, kind: 'speak', src: 'ko', dst: 'en', orig: '문장' + i, trans: 't' + i, status: 'done', star: true }));
    const a = await open({ ls: { 'ieum.items': items } }); await click(a, '#sits button', '내 문장'); ok('40개 모두', await a.page.locator('#phrases .chip').count() === 41);
    await click(a, '#themBtn'); await click(a, '#sheet button', '일본어'); await w(a); ok('데이터로 몰래 안 받음', !(await a.calls()).some((c) => c[0] === 'translateMany'));
    await click(a, '#phrases .chip', '문장39'); await w(a, 900); ok('새 언어로', /\[ja\] 문장39/.test(await a.text('#feedList')));
    ok('나머지도 저절로', await a.page.locator('#phrases .chip.wait').count() === 0); await click(a, '#phrases .chip', '문장38'); await w(a, 300);
    ok('일본어로 읽음', (await a.calls()).filter((c) => c[0] === 'speak').pop()[3] === 'ja-JP'); await end(a, '내문장');
  },
  async 도구() {
    const a = await open({}); await click(a, '#themBtn'); await click(a, '#sheet button', '프랑스어'); await tool(a, '출발 준비'); if (OUT) await a.shot(OUT + '/ready0.png');
    await click(a, '#sheet .save'); await w(a, 1800); let t = await a.text('#sheet'); ok('준비 완료', (t.match(/준비됨/g) || []).length === 5, t); if (OUT) await a.shot(OUT + '/ready.png'); await a.back();
    await a.page.evaluate(() => { M.fail.translate = 'download'; M.fail.speak = 'nolang'; }); await click(a, '#sits button', '식당'); await click(a, '#phrases .chip', '맵나요'); await w(a); ok('인터넷 없이 문장', /\[fr\]/.test(await a.text('#feedList')));
    await tool(a, '출발 준비'); await click(a, '#sheet .save'); await w(a, 1500); t = await a.text('#sheet'); ok('실패 이유', /번역 팩을 받지 못했어요/.test(t) || /음성을 받아/.test(t), t); await a.back();
    await tool(a, '못 먹는 것'); for (const k of ['땅콩', '새우', '우유']) await click(a, '.pick', k); if (OUT) await a.shot(OUT + '/diet0.png'); await click(a, '#sheet .save'); t = await a.text('#big'); ok('프랑스어 카드', /allergique[\s\S]*Cacahuètes[\s\S]*Lait[\s\S]*Crevettes[\s\S]*땅콩|Cacahuètes/.test(t), t); if (OUT) await a.shot(OUT + '/diet.png'); await a.back();
    await tool(a, '못 먹는 것'); ok('고른 것 기억', await a.page.locator('.pick[aria-pressed=true]').count() === 3); await a.back();
    await tool(a, '가격 판'); for (const k of ['1', '2', '.', '5']) await a.page.locator('.pb-pad').getByText(k, { exact: true }).click(); t = await a.text('#big'); ok('유로 12.5', /12\.5/.test(t) && /19,380원/.test(t), t); if (OUT) await a.shot(OUT + '/price.png');
    await click(a, '.pb-cur'); await click(a, '#sheet button', '일본 엔'); ok('엔은 소수 없음', /JPY[\s\S]*12[\s\S]*000/.test(await a.text('#big')) && !/12\.5/.test(await a.text('#big'))); await a.back(); ok('뒤로 가기로 닫힘', await a.page.locator('#big').isHidden());
    await click(a, '#sits button', '교통'); await a.page.evaluate(() => { M.fail = {}; }); await click(a, '#phrases .chip', '○○'); await a.page.fill('#sheet input', 'Louvre'); await click(a, '#sheet .save'); await w(a); ok('빈칸 문장', /이 버스 Louvre 가요/.test(await a.text('#feedList')) && !/○○/.test(await a.text('#feedList'))); await end(a, '도구');
  },
  async 마주보기() {
    const a = await open({}); await click(a, '#tFace'); await click(a, '#fMeMic'); await w(a, 900); ok('내가 한 말', /내가 한 말: 화장실이/.test(await a.text('#fMeSub')) || /Turn left/.test(await a.text('.half.me')), await a.text('.half.me')); await end(a, '마주보기');
    const b = await open({ delay: 300 }); await click(b, '#tFace'); await b.page.evaluate(() => { M.fail.translate = 'hang'; }); await click(b, '#fMeMic'); await w(b, 600); ok('고치기 단추', await b.page.locator('.fh-edit').isVisible());
    await b.page.evaluate(() => { M.fail = {}; }); await b.browser.close();
  },
  async 화면() {
    for (const [W, H] of [[360, 740], [320, 640], [390, 844]]) for (const font of [1, 1.15, 1.3]) for (const tz of ['Asia/Seoul', 'Asia/Tokyo']) {
      const a = await open({ w: W, h: H, tz, ls: { 'ieum.font': font } }); await click(a, '#btnListen'); await w(a, 500);
      const v = await a.page.evaluate(() => { const f = document.querySelector('#feed').getBoundingClientRect(), t = [...document.querySelectorAll('#feedList .trans')].pop().getBoundingClientRect(); return { see: Math.round(100 * Math.max(0, Math.min(f.bottom, t.bottom) - Math.max(f.top, t.top)) / t.height), feed: Math.round(f.height) }; });
      ok(`번역문 보임 ${W}x${H} x${font} ${tz}`, v.see >= 95, v);
      const wd = await a.wide(); ok(`넘침 ${W} x${font}`, wd.innerWidth === W && !wd.out.length, wd);
      if (OUT && H === 740 && tz === 'Asia/Tokyo') await a.shot(`${OUT}/feed${font}.png`); await a.browser.close();
    }
    const items = [...Array(20)].map((_, i) => ({ id: i + 1, kind: 'speak', src: 'ko', dst: 'en', orig: '글' + i, trans: 't' + i, status: 'done' }));
    const a = await open({ ls: { 'ieum.items': items } }); await w(a, 3000); ok('백업 알림 뜸', await a.page.locator('#bakSlot > *').count() === 1); if (OUT) await a.shot(OUT + '/bak.png');
    ok('버튼 안 덮음', await a.page.evaluate(() => ['tFace', 'tAddr', 'tSos', 'btnSet', 'meBtn', 'themBtn', 'btnListen'].every((id) => { const b = document.getElementById(id).getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2).closest('#' + id); }))); await end(a, '화면');
    const k = await open({ h: 400 }); await k.page.fill('#txt', '키보드'); await k.page.press('#txt', 'Enter'); await w(k); ok('키보드 높이에서 결과', await k.page.evaluate(() => { const f = document.querySelector('#feed').getBoundingClientRect(), t = document.querySelector('.trans').getBoundingClientRect(); return t.top >= f.top - 1 && t.bottom <= f.bottom + 1; })); if (OUT) await k.shot(OUT + '/kb.png'); await end(k, '키보드');
  },
  async 새버전() {
    const a = await open({ latest: 'v2.0.99' }); await w(a, 800); await a.page.evaluate(() => onNative({ type: 'latest', latest: '2099', current: '2011' })); await a.page.evaluate(() => AppInfo.open()); await w(a);
    ok('새 버전 표시', /새 버전/.test(await a.page.evaluate(() => [...document.querySelectorAll('*')].map((e) => e.shadowRoot).filter(Boolean).map((r) => r.textContent).join(' ').replace(/새 버전 확인/g, '')))); await end(a, '새버전');
  },
};
(async () => {
  const todo = Object.entries(T), t0 = Date.now(); // 묶음끼리 상관없어 함께 돌림 (CPU 수만큼, 많아도 4개)
  const run = async () => { for (let x; (x = todo.shift());) { try { await x[1](); } catch (e) { bad++; console.log('❗', x[0], '멈춤', e.message.split('\n').slice(0, 4).join(' ')); } } };
  todo.sort((a) => (a[0] === '화면' ? -1 : 0)); // 가장 긴 것부터
  await Promise.all(Array.from({ length: Math.min(4, Math.max(1, require('os').cpus().length)) }, run));
  console.log(bad ? `실패 ${bad} / ${n}` : `✅ 모두 통과 ${n}`, Math.round((Date.now() - t0) / 1000) + '초'); process.exit(bad ? 1 : 0);
})();
