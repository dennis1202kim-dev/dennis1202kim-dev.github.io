/* LUWA analytics v1.0 — no analytics network activity before opt-in. */
(() => {
  'use strict';
  const cfg = window.LUWA_CONFIG || {}, key='luwa_analytics_consent_v1';
  const test = ['localhost','127.0.0.1',''].includes(location.hostname) && typeof window.LUWA_TEST_SINK==='function';
  const valid = /^G-[A-Z0-9]+$/.test(cfg.measurementId||'');
  if (!test && !valid) return; // Keep the public page unchanged until configured.
  const params = new URLSearchParams(location.search);
  const token = (s,fallback) => /^[a-z0-9][a-z0-9_-]{0,59}$/i.test(s||'') ? s.toLowerCase() : fallback;
  const ref = (()=>{try{return new URL(document.referrer).hostname.toLowerCase()}catch{return ''}})();
  const refChannel = /(^|\.)instagram\.com$/.test(ref)?'instagram':/(^|\.)(youtube\.com|youtu\.be)$/.test(ref)?'youtube':/(^|\.)(x\.com|twitter\.com|t\.co)$/.test(ref)?'x':/(^|\.)naver\.com$/.test(ref)?'naver':/(^|\.)kakao\.com$/.test(ref)?'kakao':/(^|\.)google\.[a-z.]+$/.test(ref)?'google':ref && ref!==location.hostname?'other_referral':'direct_unknown';
  const sources=['instagram','youtube','x','kakao','naver','google','facebook','email','qr','direct_unknown','other_referral','other'];
  const source=token(params.get('utm_source'),refChannel), medium=token(params.get('utm_medium'),params.has('utm_source')?'other':'untracked');
  const channel=(sources.includes(source)?source:'other')+'_'+(['social','paid_social','cpc','video','email','messenger','qr','organic','referral','untracked','other'].includes(medium)?medium:'other');
  const context={luwa_channel:channel,luwa_campaign:token(params.get('utm_campaign'),'untracked'),luwa_promo:token(params.get('utm_content'),'none')};
  const clean=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ');
  function canonical(s){
    s=clean(s).replace(/\s*\(feat\.[^)]*\)/gi,'').replace(/\s*\(Vocal\.?\s*/gi,' (Vocal. ');
    s=s.replace(/^어떤의미/,'어떤 의미').replace(/\s*\(Inst\.\)/i,' (Inst.)').replace(/\s*\(Acoustic Ver\.\)/i,' (Acoustic Ver.)');
    return s.trim().slice(0,90);
  }
  function classify(a){
    let u; try {u=new URL(a.href,location.href)} catch{return null}
    if(u.protocol!=='https:')return null;
    const host=u.hostname.toLowerCase();
    const platform=host==='music.youtube.com'?'youtube_music':host==='www.melon.com'||host==='melon.com'?'melon':host==='www.genie.co.kr'||host==='genie.co.kr'?'genie':host==='music.bugs.co.kr'?'bugs':host==='open.spotify.com'?'spotify':host==='music.apple.com'?'apple_music':null;
    if(!platform)return null;
    const track=a.closest('.track'), story=a.closest('.luwa-story'), latest=a.closest('.luwa-latest'), custom=a.closest('[data-luwa-track]'), album=a.closest('.album-links');
    let title, kind='track';
    if(custom)title=custom.dataset.luwaTrack;
    else if(track)title=track.dataset.search||track.querySelector('.track-name span:last-child')?.textContent;
    else if(story)title=story.querySelector('h3')?.textContent;
    else if(latest)title=latest.querySelector('h3')?.textContent;
    else if(album){title=album.closest('.album-card')?.dataset.album;kind='album'}
    else {title='artist';kind='artist'}
    title=canonical(title); if(!title)return null;
    const destination=kind==='track'?(a.dataset.ytmusicKind==='search'||u.pathname==='/search'?'search':'track'):kind;
    return {track:kind==='track'?title:kind==='album'?'앨범: '+title:'아티스트',platform,destination,kind};
  }
  let consent=false, started=false, observer, loaded=false;
  const seen=new Set(), converted=new Set(); let pageConverted=false;
  function send(name,track='none',platform='none',destination='none'){
    if(!consent||(!test&&!valid))return;
    const p={...context,luwa_track:track,luwa_platform:platform,luwa_destination:destination};
    if(test)window.LUWA_TEST_SINK(name,p); else window.gtag('event',name,p);
  }
  function loadGA(){
    if(test||loaded||!valid)return;
    loaded=true; window.dataLayer=window.dataLayer||[]; window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
    window['ga-disable-'+cfg.measurementId]=false;
    window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js',new Date()); window.gtag('config',cfg.measurementId,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+location.pathname,page_referrer:''});
    const el=document.createElement('script');el.async=true;el.src='https://www.googletagmanager.com/gtag/js?id='+cfg.measurementId;document.head.append(el);
  }
  function exposure(m){if(m.kind==='track'&&!seen.has(m.track)){seen.add(m.track);send('luwa_track_view',m.track)}}
  function watch(){observer?.disconnect(); if(!('IntersectionObserver' in window))return; observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting && e.intersectionRatio>=.25){const m=classify(e.target);if(m)exposure(m)}},{threshold:.25});document.querySelectorAll('a[href]').forEach(a=>{if(classify(a)?.kind==='track')observer.observe(a)})}
  function start(){if(!test&&!valid)return;consent=true;loadGA();if(valid)window['ga-disable-'+cfg.measurementId]=false;if(loaded)window.gtag('consent','update',{analytics_storage:'granted'});if(!started){started=true;send('luwa_visit')}watch()}
  function stop(){consent=false;observer?.disconnect();if(valid)window['ga-disable-'+cfg.measurementId]=true;if(loaded)window.gtag('consent','update',{analytics_storage:'denied'});}
  function onClick(e){if(!consent||!e.isTrusted)return;if(e.type==='auxclick'&&e.button!==1)return;const a=e.target.closest?.('a[href]'),m=a&&classify(a);if(!m)return; if(m.kind==='track'){exposure(m);if(!converted.has(m.track)){converted.add(m.track);send('luwa_track_click_page',m.track)}if(!pageConverted){pageConverted=true;send('luwa_click_page')}}send('luwa_link_click',m.track,m.platform,m.destination);}
  document.addEventListener('click',onClick,true);document.addEventListener('auxclick',onClick,true);
  const panel=document.createElement('aside');panel.setAttribute('aria-label','방문 분석 설정');panel.style.cssText='max-width:1080px;margin:20px auto;padding:12px 18px;font:14px/1.6 system-ui;color:#514b42;border-top:1px solid #c8c1b5';
  const msg=document.createElement('span'); const yes=document.createElement('button'),no=document.createElement('button');yes.textContent='분석 허용';no.textContent='분석 거부 / 철회';for(const b of [yes,no]){b.type='button';b.style.cssText='margin:5px;padding:6px 10px;cursor:pointer'}
  const state=()=>{msg.textContent=!test&&!valid?'방문 분석 미설정 (데이터 전송 없음). ':consent?'방문 분석 허용 상태. ':'선택 사항: Google Analytics로 홍보 유입 및 음악 링크 클릭을 분석합니다. 쿠키를 사용할 수 있으며 언제든 철회할 수 있습니다. ';yes.disabled=consent||(!test&&!valid);no.disabled=!consent&&stored()==='no';};
  function stored(){try{return localStorage.getItem(key)}catch{return null}}
  function save(v){try{localStorage.setItem(key,v)}catch{}}
  yes.onclick=()=>{save('yes');start();state()};no.onclick=()=>{save('no');stop();state()};
  panel.append(msg,yes,no);if(cfg.privacyContact){const p=document.createElement('p');p.textContent='개인정보 문의: '+cfg.privacyContact;panel.append(p)}const main=document.querySelector("#music-main");if(main)main.before(panel);else document.body.append(panel);
  if(stored()==='yes')start();state();
})();
