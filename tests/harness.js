// 사용: const {open}=require('./harness.js'); const {page,browser,tap,back,text,shot,native}=await open({w:360,h:740,...})
const {chromium}=require('playwright');const fs=require('fs');
const HTML=process.env.IEUM_HTML||require('path').join(__dirname,'../android/assets/index.html');
async function open(o={}){
 o=Object.assign({w:360,h:740,country:'KR',ls:null,latest:null,delay:60,dark:false,tz:'Asia/Seoul',noNative:false},o);
 const browser=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const ctx=await browser.newContext({viewport:{width:o.w,height:o.h},hasTouch:true,isMobile:true,deviceScaleFactor:1,colorScheme:o.dark?'dark':'light',locale:'ko-KR',timezoneId:o.tz});
 const page=await ctx.newPage();page.errors=[];
 page.on('pageerror',e=>page.errors.push('pageerror '+e.message));
 page.on('console',m=>{if(m.type()==='error')page.errors.push('console '+m.text())});
 await page.route('**/*',r=>{const u=r.request().url();
  if(u.startsWith('https://appassets.androidplatform.net/assets/index.html'))return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(HTML)});
  if(u.includes('api.github.com'))return o.latest?r.fulfill({json:{tag_name:o.latest,html_url:'https://github.com/mini-2026/ieum/releases/latest',assets:[]}}):r.abort();
  return u.startsWith('data:')||u.startsWith('blob:')?r.continue():r.abort();});
 if(!o.noNative)await page.addInitScript(o=>{
  // mock: 상태는 window.M 에서 바꿀 수 있음. M.calls = 네이티브 호출 기록
  const M=window.M={calls:[],fail:{},delay:o.delay,heard:{},photo:null,camPerm:true,backup:null,openText:null,ver:o.ver||null};
  const send=(x,d)=>setTimeout(()=>window.onNative&&window.onNative(x),d==null?M.delay:d);
  const res=(fn,id,x)=>{const f=M.fail[fn];if(f==='hang')return;f?send({id,ok:false,code:f.code||f,error:f.error||''}):send(Object.assign({id,ok:true},x));};
  const det=t=>/[가-힣]/.test(t)?'ko':/[ぁ-んァ-ン]/.test(t)?'ja':/[\u4e00-\u9fff]/.test(t)?'zh':/[ก-๙]/.test(t)?'th':/[đăơư]|[ạ-ỹ]/i.test(t)?'vi':'en';
  const tr=(t,a,b)=>'['+b+'] '+t; // 가짜 번역: "[en] 원문"
  const log=(n,a)=>M.calls.push([n].concat([].slice.call(a)));
  window.Ieum={
   version(){return M.ver||o.appver||'2.0.11'},country(){return o.country},
   rates(){log('rates',arguments);send({type:'rates',rates:{USD:1400,JPY:9.3,VND:0.055,EUR:1550},date:'2026-12-30'})},
   translate(id,t,a,b){log('translate',arguments);res('translate',id,{text:tr(t,a,b)})},
   translateMany(id,j,a,b){log('translateMany',[id,'('+JSON.parse(j).length+')',a,b]);res('translateMany',id,{list:JSON.parse(j).map(t=>tr(t,a,b))})},
   detect(id,t){log('detect',arguments);res('detect',id,{code:det(t)})},
   prepare(a,b){log('prepare',arguments)},keepOn(v){log('keepOn',arguments)},bright(v){log('bright',arguments)},
   listen(id,bcp,p){log('listen',arguments);res('listen',id,{text:M.heard[bcp]||({ko:'화장실이 어디예요',en:'Turn left at the corner',ja:'まっすぐ行ってください'}[bcp.slice(0,2)]||'hello '+bcp)})},
   speak(k,t,b,r){log('speak',arguments);const f=M.fail.speak;send(f?{type:'spoke',key:k,ok:false,code:f}:{type:'spoke',key:k,ok:true},400)},
   stopSpeak(){log('stopSpeak',arguments)},
   photo(id,src,sc){log('photo',arguments);res('photo',id,M.photo||{img:M.pic(),lines:M.menu})},
   ocrImage(id,b,sc){log('ocrImage',[id,sc]);res('ocrImage',id,{lines:M.menu,w:600,h:800})},
   camPerm(id){log('camPerm',arguments);M.camPerm?send({id,ok:true}):send({id,ok:false,code:'denied'})},
   dial(n){log('dial',arguments)},copy(t){log('copy',arguments)},appSettings(){log('appSettings',arguments)},
   openUpdate(){log('openUpdate',arguments)},updateInBrowser(){log('updateInBrowser',arguments)},
   backupSave(n,t){log('backupSave',[n,t.length]);M.backup=t;setTimeout(()=>AppInfo.backupDone(!M.fail.backupSave,M.fail.backupSave||''),M.delay)},
   backupOpen(){log('backupOpen',arguments);setTimeout(()=>AppInfo.backupOpened(M.openText),M.delay)}
  };
  // 사진 속 글자: b=[x1,y1,x2,y2] (600x800 사진 기준). 바꿔서 시험할 것
  M.menu=[['BREAKFAST',60,40,300,80],['Pancakes',60,120,240,150],['$12.50',460,120,560,150],['Grilled Salmon',60,190,300,220],['$24',500,190,560,220],['Coffee',60,260,170,290],['$4.00',470,260,560,290],['Open 09:00 - 22:00',60,700,400,730]].map(r=>({t:r[0],b:r.slice(1)}));
  M.pic=()=>{const c=document.createElement('canvas');c.width=600;c.height=800;const g=c.getContext('2d');g.fillStyle='#f4ecd8';g.fillRect(0,0,600,800);g.fillStyle='#222';g.font='28px sans-serif';M.menu.forEach(l=>g.fillText(l.t,l.b[0],l.b[3]-4));return c.toDataURL('image/jpeg',.8)};
 },o);
 if(o.ls)await page.addInitScript(l=>{if(!sessionStorage.__s){sessionStorage.__s=1;for(const k in l)localStorage.setItem(k,typeof l[k]==='string'?l[k]:JSON.stringify(l[k]))}},o.ls);
 await page.goto('https://appassets.androidplatform.net/assets/index.html');await page.waitForTimeout(500);
 return {browser,ctx,page,tap:async s=>{await page.locator(s).first().click({timeout:3000});await page.waitForTimeout(300)},
  back:()=>page.evaluate(()=>window.onBackKey()), // 폰 뒤로 가기. false면 앱이 꺼짐
  text:s=>page.locator(s||'body').first().innerText(),shot:p=>page.screenshot({path:p}),
  calls:()=>page.evaluate(()=>M.calls),set:(f,a)=>page.evaluate(f,a),
  wide:()=>page.evaluate(()=>{const r=[];const w=innerWidth;(function f(R){R.querySelectorAll('*').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.right>w+1||b.left<-1)&&getComputedStyle(e).position!=='fixed'&&!e.closest('.sits,.phrases'))r.push(e.tagName+'.'+e.className+' '+Math.round(b.left)+'~'+Math.round(b.right));if(e.shadowRoot)f(e.shadowRoot)})})(document);return {innerWidth:w,out:r.slice(0,15)}})};
}
module.exports={open};
