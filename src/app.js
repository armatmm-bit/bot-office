'use strict';
(function(){
const BUILD = __BUILD__;
const BOTDATA = __BOTS__;
document.getElementById('buildTag').textContent = 'BUILD ' + BUILD;

// ---------- Quran data ----------
const AYAT = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const SURA = ['Аль-Фатиха','Аль-Бакара','Аль Имран','Ан-Ниса','Аль-Маида','Аль-Анам','Аль-Араф','Аль-Анфаль','Ат-Тауба','Юнус','Худ','Юсуф','Ар-Раад','Ибрахим','Аль-Хиджр','Ан-Нахль','Аль-Исра','Аль-Кахф','Марьям','Та Ха','Аль-Анбия','Аль-Хадж','Аль-Муминун','Ан-Нур','Аль-Фуркан','Аш-Шуара','Ан-Намль','Аль-Касас','Аль-Анкабут','Ар-Рум','Лукман','Ас-Саджда','Аль-Ахзаб','Саба','Фатыр','Ясин','Ас-Саффат','Сад','Аз-Зумар','Гафир','Фуссылат','Аш-Шура','Аз-Зухруф','Ад-Духан','Аль-Джасия','Аль-Ахкаф','Мухаммад','Аль-Фатх','Аль-Худжурат','Каф','Аз-Зарийат','Ат-Тур','Ан-Наджм','Аль-Камар','Ар-Рахман','Аль-Вакиа','Аль-Хадид','Аль-Муджадила','Аль-Хашр','Аль-Мумтахана','Ас-Сафф','Аль-Джумуа','Аль-Мунафикун','Ат-Тагабун','Ат-Талак','Ат-Тахрим','Аль-Мульк','Аль-Калам','Аль-Хакка','Аль-Мааридж','Нух','Аль-Джинн','Аль-Муззаммиль','Аль-Муддассир','Аль-Кияма','Аль-Инсан','Аль-Мурсалят','Ан-Наба','Ан-Назиат','Абаса','Ат-Таквир','Аль-Инфитар','Аль-Мутаффифин','Аль-Иншикак','Аль-Бурудж','Ат-Тарик','Аль-Аля','Аль-Гашия','Аль-Фаджр','Аль-Балад','Аш-Шамс','Аль-Лайль','Ад-Духа','Аш-Шарх','Ат-Тин','Аль-Аляк','Аль-Кадр','Аль-Баййина','Аз-Зальзаля','Аль-Адият','Аль-Кариа','Ат-Такасур','Аль-Аср','Аль-Хумаза','Аль-Филь','Курайш','Аль-Маун','Аль-Каусар','Аль-Кафирун','Ан-Наср','Аль-Масад','Аль-Ихлас','Аль-Фаляк','Ан-Нас'];
const TOTAL_AYAT = AYAT.reduce((a,b)=>a+b,0);
if (AYAT.length!==114 || SURA.length!==114 || TOTAL_AYAT!==6236) console.error('Quran table mismatch', AYAT.length, SURA.length, TOTAL_AYAT);
const SURA_START=[]; {let s=0; for(const n of AYAT){SURA_START.push(s); s+=n;}}
function ayahOf(i){ // i: 0..6235 -> [sura, ayah] 1-based
  let s=113; while(s>0 && SURA_START[s]>i) s--; return [s+1, i-SURA_START[s]+1]; }

// ---------- persistent khatm ----------
const LS='botOffice.khatm.v1';
let khatm={i:0,done:0,acc:0};
try{const v=JSON.parse(localStorage.getItem(LS)||'null'); if(v&&typeof v.i==='number'){khatm.i=Math.min(Math.max(0,v.i|0),TOTAL_AYAT-1); khatm.done=v.done|0;}}catch(e){}
function saveKhatm(){try{localStorage.setItem(LS,JSON.stringify({i:khatm.i,done:khatm.done}));}catch(e){}}

// ---------- prayer times (Astana) ----------
const LAT=51.1694, LNG=71.4491, TZ=5;
const D2R=Math.PI/180, R2D=180/Math.PI;
const dsin=d=>Math.sin(d*D2R), dcos=d=>Math.cos(d*D2R), dtan=d=>Math.tan(d*D2R);
const darcsin=x=>R2D*Math.asin(x), darccos=x=>R2D*Math.acos(x), darctan2=(y,x)=>R2D*Math.atan2(y,x), darccot=x=>R2D*Math.atan(1/x);
const fix=(a,b)=>{a=a-b*Math.floor(a/b); return a<0?a+b:a;};
function julian(y,m,d){ if(m<=2){y-=1;m+=12;} const A=Math.floor(y/100), B=2-A+Math.floor(A/4); return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5; }
function sunPos(jd){ const D=jd-2451545.0, g=fix(357.529+0.98560028*D,360), q=fix(280.459+0.98564736*D,360), L=fix(q+1.915*dsin(g)+0.020*dsin(2*g),360), e=23.439-0.00000036*D; const RA=darctan2(dcos(e)*dsin(L),dcos(L))/15; return {decl:darcsin(dsin(e)*dsin(L)), eqt:q/15-fix(RA,24)}; }
function prayerTimes(y,m,d){
  const jDate=julian(y,m,d)-LNG/(15*24);
  const mid=t=>fix(12-sunPos(jDate+t).eqt,24);
  const angleTime=(ang,t,ccw)=>{const dec=sunPos(jDate+t).decl, noon=mid(t); const v=darccos((-dsin(ang)-dsin(dec)*dsin(LAT))/(dcos(dec)*dcos(LAT)))/15; return noon+(ccw?-v:v);};
  const asrT=(f,t)=>{const dec=sunPos(jDate+t).decl; return angleTime(-darccot(f+dtan(Math.abs(LAT-dec))),t);};
  let t={fajr:5,sunrise:6,dhuhr:12,asr:13,sunset:18,isha:18};
  for(let it=0;it<2;it++){ const p={}; for(const k in t)p[k]=t[k]/24;
    t={fajr:angleTime(18,p.fajr,true),sunrise:angleTime(0.833,p.sunrise,true),dhuhr:mid(p.dhuhr),asr:asrT(2,p.asr),sunset:angleTime(0.833,p.sunset),isha:angleTime(17,p.isha)}; }
  for(const k in t) t[k]+=TZ-LNG/15;
  const diff=(a,b)=>fix(b-a,24); const night=diff(t.sunset,t.sunrise);
  const pf=18/60*night; if(isNaN(t.fajr)||diff(t.fajr,t.sunrise)>pf) t.fajr=t.sunrise-pf;
  const pi=17/60*night; if(isNaN(t.isha)||diff(t.sunset,t.isha)>pi) t.isha=t.sunset+pi;
  return {fajr:t.fajr,sunrise:t.sunrise,dhuhr:t.dhuhr,asr:t.asr,maghrib:t.sunset,isha:t.isha};
}
function qiblaAzimuth(){const la=LAT*D2R, lo=LNG*D2R, kla=21.4225*D2R, klo=39.8262*D2R; const y=Math.sin(klo-lo), x=Math.cos(la)*Math.tan(kla)-Math.sin(la)*Math.cos(klo-lo); return fix(Math.atan2(y,x)*R2D,360);}
function aParts(ms){const d=new Date(ms+TZ*3600e3); return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),hh:d.getUTCHours(),mi:d.getUTCMinutes(),ss:d.getUTCSeconds(),dow:d.getUTCDay()};}
const pad=n=>String(n).padStart(2,'0');
function hToMs(y,m,d,h){return Date.UTC(y,m-1,d)+(h-TZ)*3600e3;}
function fmtMs(ms){const p=aParts(ms);return pad(p.hh)+':'+pad(p.mi);}
const PNAMES={fajr:'Фаджр',sunrise:'Восход',dhuhr:'Зухр',jumua:'Джума',asr:'Аср',maghrib:'Магриб',isha:'Иша'};
function scheduleFor(ms){ // list of {key,name,ms} for Astana date of ms
  const p=aParts(ms), t=prayerTimes(p.y,p.m,p.d), fri=p.dow===5; const out=[];
  for(const k of ['fajr','sunrise','dhuhr','asr','maghrib','isha']){const key=(k==='dhuhr'&&fri)?'jumua':k; out.push({key,name:PNAMES[key],ms:hToMs(p.y,p.m,p.d,t[k]),pray:k!=='sunrise'});}
  return out; }
function nextPrayer(ms){ for(const day of [0,1]){ for(const e of scheduleFor(ms+day*864e5)) if(e.pray&&e.ms>ms) return e; } return null; }

// ---------- prayer definitions (Hanafi) ----------
const PRAYERS={
 fajr:{name:'Фаджр',units:[['сунна',2],['фард',2]]},
 dhuhr:{name:'Зухр',units:[['сунна',4],['фард',4],['сунна',2]]},
 jumua:{name:'Джума',units:[['сунна',4],['фард (джамаат)',2],['сунна',4],['сунна',2]]},
 asr:{name:'Аср',units:[['сунна',4],['фард',4]]},
 maghrib:{name:'Магриб',units:[['фард',3],['сунна',2]]},
 isha:{name:'Иша',units:[['сунна',4],['фард',4],['сунна',2],['витр (ваджиб)',3]]}
};
function unitSteps(units,S){
  for(const [type,n] of units){
    const fard=type.startsWith('фард'), witr=type.startsWith('витр');
    const push=(label,pose,dur,r)=>S.push({label,pose,dur,type,r,n});
    for(let r=1;r<=n;r++){
      if(r===1){ push('ният','stand',3,r); push('такбир тахрима','takbir',2.5,r); push('кыям · сана','fold',6,r); }
      push('кыям · Фатиха','fold',10,r);
      if(!fard||r<=2) push('кыям · сура','fold',7,r);
      if(witr&&r===3){ push('такбир перед кунутом','takbir',2.5,r); push('дуа кунут','fold',9,r); }
      push('руку','ruku',6,r); push('кауме','stand',3,r); push('суджуд','sujud',6,r); push('джальса','sit',3,r); push('суджуд (2-й)','sujud',6,r);
      if(r===n){ push('каада · ташаххуд','sit',9,r); push('каада · салават','sit',7,r); push('каада · дуа','sit',5,r); push('салям направо','salamR',2.5,r); push('салям налево','salamL',2.5,r); }
      else if(r%2===0){ push('каада · ташаххуд','sit',9,r); push('подъём','stand',2,r); }
      else push('подъём','stand',2,r);
    }
  }
  return S;
}
function buildSteps(key){
  const S=unitSteps(PRAYERS[key].units,[]);
  S.push({after:'kursi',label:'Аят аль-Курси',pose:'sit',dur:18});
  S.push({after:'tasbih',label:'Тасбихат',pose:'sit',dur:100*0.7});
  S.push({after:'dua',label:'Дуа',pose:'dua',dur:10});
  S.push({after:'wipe',label:'Дуа · протирание лица',pose:'wipe',dur:2.5});
  return S;
}
const NAFL_STATUS='Нафиль-намаз, 2 ракаата';
function buildNaflSteps(){const S=unitSteps([['нафиль',2]],[]); S[0].label='ният · 2 ракаата нафиля'; return S;}
function tasbihText(el){const c=Math.min(99,Math.floor(el/0.7)); if(c<33)return 'СубханАллах '+(c+1)+'/33'; if(c<66)return 'Альхамдулиллях '+(c-32)+'/33'; return 'Аллаху акбар '+(c-65)+'/34';}

// ---------- THREE setup ----------
const view=document.getElementById('view');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
view.appendChild(renderer.domElement);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x2a323c);
scene.add(new THREE.HemisphereLight(0xf4f1ea,0x8a96a3,0.7));
scene.add(new THREE.AmbientLight(0xfff8f0,0.32));
const sun=new THREE.DirectionalLight(0xfff3e0,0.55); sun.position.set(-18,42,24); scene.add(sun);
const fill=new THREE.DirectionalLight(0xdde7f5,0.22); fill.position.set(30,24,-16); scene.add(fill);
const lamp=new THREE.PointLight(0xffe6c4,0.35,18,2); lamp.position.set(5,3.1,4); scene.add(lamp);
const persp=new THREE.PerspectiveCamera(45,1,0.1,500);
const ortho=new THREE.OrthographicCamera(-1,1,1,-1,0.1,200);
let mode='3d';
const orbit={az:-0.45,el:0.95,dist:44,tx:22,tz:15};
const topv={cx:22,cz:15,h:17};
const W=44, H=30;

const matCache={};
function mat(c,o){const k=c+'_'+(o||1); if(!matCache[k]) matCache[k]=new THREE.MeshPhongMaterial({color:c,transparent:o<1,opacity:o||1,shininess:22,specular:0x333333}); return matCache[k];}
function matGlass(o){return new THREE.MeshPhongMaterial({color:0xb9d4ea,transparent:true,opacity:o==null?0.22:o,shininess:90,specular:0xffffff,depthWrite:false});}
function texRepeat(t,u,v){t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(u,v); t.anisotropy=4; return t;}
function box(w,h,d,c,x,y,z,parent,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c,o)); m.position.set(x,y,z); (parent||scene).add(m); return m;}
function cyl(rt,rb,h,c,x,y,z,parent,seg){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),mat(c)); m.position.set(x,y,z);(parent||scene).add(m);return m;}
function sph(r,c,x,y,z,parent){const m=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),mat(c)); m.position.set(x,y,z);(parent||scene).add(m);return m;}
function canvasTex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(cv);t.anisotropy=4;return {t,cv,g};}

// floor & zones
{
  const ft=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle='#e6e2da'; g.fillRect(0,0,w,h);
    g.strokeStyle='rgba(80,70,60,0.07)'; g.lineWidth=2;
    for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,h);g.stroke();
      g.beginPath();g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke();}
    for(let i=0;i<600;i++){g.fillStyle='rgba(0,0,0,'+(Math.random()*0.025).toFixed(3)+')';g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  });
  const fl=new THREE.Mesh(new THREE.BoxGeometry(W,0.1,H),new THREE.MeshPhongMaterial({map:texRepeat(ft.t,10,7),color:0xffffff,shininess:10,specular:0x111111}));
  fl.position.set(W/2,-0.05,H/2); scene.add(fl);
}
const zoneFloor=(x0,z0,x1,z1,c)=>box(x1-x0,0.025,z1-z0,c,(x0+x1)/2,0.02,(z0+z1)/2);
zoneFloor(0,0,10,9,0xd7c4a8);    // director — light oak rug
zoneFloor(0,22,10,30,0xe9e4d6);  // reception
zoneFloor(31,0,44,13,0x2a6a4c);  // namazkhana carpet
zoneFloor(32,15,44,30,0xd5e0d6); // lounge
zoneFloor(0,10.5,10,20.5,0xe4e8ee); // meeting
// outer low border
const wallC=0xf4f2ee;
function wall(x0,z0,x1,z1,h,c,o){const w=Math.abs(x1-x0)||0.15, d=Math.abs(z1-z0)||0.15; return box(w,h,d,c||wallC,(x0+x1)/2,h/2,(z0+z1)/2,null,o);}
wall(0,0,31,0,0.5); wall(0,0,0,30,0.5); wall(44,13,44,30,0.5); wall(0,30,3,30,0.5); wall(7,30,44,30,0.5);
// board wall segment
wall(11.5,0,30.5,0,3.2,0xf4f4f0);
// director cabinet: modern glass partitions with thin metal frames
function glassWall(x0,z0,x1,z1,h){
  const w=Math.abs(x1-x0)||0.06, d=Math.abs(z1-z0)||0.06;
  const g=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),matGlass(0.2));
  g.position.set((x0+x1)/2,h/2,(z0+z1)/2); scene.add(g);
  // metal frame
  const fw=Math.max(w,0.04), fd=Math.max(d,0.04);
  box(fw,0.04,fd,0x8a93a0,(x0+x1)/2,0.02,(z0+z1)/2);
  box(fw,0.04,fd,0x8a93a0,(x0+x1)/2,h-0.02,(z0+z1)/2);
  if(w<0.2){box(0.04,h,0.04,0x8a93a0,x0,h/2,Math.min(z0,z1)); box(0.04,h,0.04,0x8a93a0,x0,h/2,Math.max(z0,z1));}
  else {box(0.04,h,0.04,0x8a93a0,Math.min(x0,x1),h/2,z0); box(0.04,h,0.04,0x8a93a0,Math.max(x0,x1),h/2,z0);}
}
glassWall(10,0,10,6,2.6); glassWall(10,8,10,9,2.6); glassWall(0,9,10,9,2.6);
// namazkhana walls
wall(31,0,44,0,3.4,0xf3efe2); wall(44,0,44,13,3.4,0xf3efe2);
wall(31,0,31,10.3,1.1,0xf3efe2); wall(31,12.7,31,13,1.1,0xf3efe2); wall(31,13,44,13,1.1,0xf3efe2);

// ---------- mihrab & qibla corner ----------
const CORNER={x:44,z:0};
const MIHRAB={x:43.0,z:1.0}; // centre of the diagonal mihrab panel = qibla target
const ROOMC={x:37.5,z:6.5};
{
  const tex=canvasTex(512,620,(g,w,h)=>{
    g.fillStyle='#f3efe2';g.fillRect(0,0,w,h);
    g.fillStyle='#1f5f45'; g.beginPath(); g.moveTo(80,h); g.lineTo(80,360); g.quadraticCurveTo(80,230,256,200); g.quadraticCurveTo(432,230,432,360); g.lineTo(432,h); g.closePath(); g.fill();
    g.strokeStyle='#d4af37'; g.lineWidth=14; g.stroke();
    g.fillStyle='#14412f'; g.beginPath(); g.moveTo(140,h); g.lineTo(140,390); g.quadraticCurveTo(140,290,256,265); g.quadraticCurveTo(372,290,372,390); g.lineTo(372,h); g.closePath(); g.fill();
    g.fillStyle='#d4af37'; g.font='bold 150px "Amiri","Noto Naskh Arabic","Noto Sans Arabic",serif'; g.textAlign='center'; g.textBaseline='middle'; g.direction='rtl';
    g.fillText('الله',256,100);
  });
  const pw=2*Math.SQRT2, ph=3.4;
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:tex.t}));
  pl.position.set(43.0-0.04,ph/2,1.0+0.04); pl.rotation.y=-Math.PI/4; scene.add(pl);
  // backing triangle (corner filler)
  const sh=new THREE.Shape(); sh.moveTo(0,0); sh.lineTo(-2,0); sh.lineTo(0,2); sh.closePath();
  const tri=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:ph,bevelEnabled:false}),mat(0xe8e2cf));
  tri.rotation.x=Math.PI/2; tri.position.set(44,ph,0); // shape (x,y)->(x,z), extrudes downward to the floor
  scene.add(tri);
  // floor plate readable from above
  const ft=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#14412f';g.fillRect(0,0,w,h);g.strokeStyle='#d4af37';g.lineWidth=12;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#d4af37';g.font='bold 150px "Amiri","Noto Naskh Arabic",serif';g.textAlign='center';g.textBaseline='middle';g.fillText('الله',w/2,h/2+10);});
  const fp=new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.8),new THREE.MeshBasicMaterial({map:ft.t}));
  fp.rotation.x=-Math.PI/2; fp.rotation.z=-Math.PI/4; fp.position.set(42.35,0.03,1.65); scene.add(fp);
  // small lamp/minbar-like step next to mihrab
  box(0.6,0.5,0.6,0x6b4a2b,41.3,0.25,0.5);
}
// prayer spots: imam alone in front, centred; saffs in straight rows parallel to the qibla wall.
// Every rug and worshipper faces the SAME qibla direction (along AX), not toward the imam.
const AX=(()=>{const dx=MIHRAB.x-ROOMC.x, dz=MIHRAB.z-ROOMC.z, l=Math.hypot(dx,dz); return {x:dx/l,z:dz/l};})();
const PERP={x:-AX.z,z:AX.x};
const QIBLA_YAW=Math.atan2(AX.x, AX.z);
const qiblaYaw=()=>QIBLA_YAW;
const SPOTS=[];
SPOTS.push({x:MIHRAB.x-AX.x*2.05, z:MIHRAB.z-AX.z*2.05, imam:true});
for(let k=1;k<=2;k++){const d=2.05+2.15*k; for(const off of [-1.65,-0.55,0.55,1.65]) SPOTS.push({x:MIHRAB.x-AX.x*d+PERP.x*off, z:MIHRAB.z-AX.z*d+PERP.z*off});}
const NAFL_SPOTS=[];
for(const off of [-2.4,-0.8,0.8,2.4]) NAFL_SPOTS.push({x:MIHRAB.x-AX.x*8.6+PERP.x*off, z:MIHRAB.z-AX.z*8.6+PERP.z*off, nafl:true});
for(const off of [-1.6,0,1.6]) NAFL_SPOTS.push({x:MIHRAB.x-AX.x*10.8+PERP.x*off, z:MIHRAB.z-AX.z*10.8+PERP.z*off, nafl:true});
// rugs
{
  const rt=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#8b1e2d';g.fillRect(0,0,w,h);g.strokeStyle='#e8c66a';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle='#5a1020';g.beginPath();g.moveTo(24,90);g.quadraticCurveTo(24,30,64,22);g.quadraticCurveTo(104,30,104,90);g.lineTo(104,230);g.lineTo(24,230);g.closePath();g.fill();
    g.strokeStyle='#e8c66a';g.lineWidth=3;g.stroke();});
  const it=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#1d4e89';g.fillRect(0,0,w,h);g.strokeStyle='#f1d27a';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle='#123766';g.beginPath();g.moveTo(24,90);g.quadraticCurveTo(24,30,64,22);g.quadraticCurveTo(104,30,104,90);g.lineTo(104,230);g.lineTo(24,230);g.closePath();g.fill();g.strokeStyle='#f1d27a';g.lineWidth=3;g.stroke();});
  const nt=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#2e6b3a';g.fillRect(0,0,w,h);g.strokeStyle='#e8d48a';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);
    g.fillStyle='#1f4d29';g.beginPath();g.moveTo(24,90);g.quadraticCurveTo(24,30,64,22);g.quadraticCurveTo(104,30,104,90);g.lineTo(104,230);g.lineTo(24,230);g.closePath();g.fill();g.strokeStyle='#e8d48a';g.lineWidth=3;g.stroke();});
  const yaw=QIBLA_YAW;
  for(const s of SPOTS.concat(NAFL_SPOTS)){
    const rug=new THREE.Mesh(new THREE.PlaneGeometry(0.95,1.8),new THREE.MeshPhongMaterial({map:(s.imam?it:s.nafl?nt:rt).t,shininess:8}));
    // plane: +Y of texture (arch) points the same qibla way for every rug
    rug.rotation.order='YXZ'; rug.rotation.y=yaw+Math.PI; rug.rotation.x=-Math.PI/2;
    const c=0.28; rug.position.set(s.x+Math.sin(yaw)*c,0.035,s.z+Math.cos(yaw)*c); scene.add(rug);
  }
}

// ---------- task/khatm board (3D) ----------
const board=canvasTex(2048,512,()=>{});
{const m=new THREE.Mesh(new THREE.PlaneGeometry(16,4),new THREE.MeshBasicMaterial({map:board.t})); m.position.set(21,1.9,0.12); scene.add(m);
 box(16.3,4.3,0.08,0x5b4630,21,1.9,0.06);}

// ---------- furniture ----------
function chair(x,z,yaw){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=yaw; scene.add(g);
  // 5-star base
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5; box(0.36,0.04,0.06,0x6b7380,Math.sin(a)*0.16,0.05,Math.cos(a)*0.16,g); sph(0.035,0x444b54,Math.sin(a)*0.32,0.04,Math.cos(a)*0.32,g);}
  cyl(0.03,0.03,0.38,0x8a93a0,0,0.26,0,g);
  box(0.48,0.07,0.48,0x3a414c,0,0.48,0,g);
  box(0.46,0.55,0.06,0x4b5563,0,0.78,-0.22,g);
  box(0.05,0.16,0.28,0x3a414c,0.24,0.58,0,g); box(0.05,0.16,0.28,0x3a414c,-0.24,0.58,0,g);
  return g;
}
function plant(x,z,s){s=s||1; cyl(0.2*s,0.16*s,0.38*s,0xc2b8a5,x,0.19*s,z); cyl(0.16*s,0.13*s,0.12*s,0x5a6b4a,x,0.4*s,z); sph(0.4*s,0x3f9a55,x,0.82*s,z); sph(0.26*s,0x2e7d43,x+0.18*s,0.7*s,z+0.08*s); sph(0.22*s,0x4caf65,x-0.16*s,0.72*s,z-0.1*s);}
function sofa(x,z,w,yaw,c){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);box(w,0.12,0.92,c,0,0.34,0,g);box(w,0.22,0.92,0x2a2f36,0,0.11,0,g);box(w,0.46,0.14,c,0,0.62,-0.4,g);box(0.1,0.28,0.9,c,w/2-0.05,0.5,0,g);box(0.1,0.28,0.9,c,-(w/2-0.05),0.5,0,g);return g;}
// director — light executive desk
box(2.6,0.06,1.2,0xe8dcc8,5,0.74,3.45); box(2.5,0.62,1.05,0xf3f1ed,5,0.34,3.45);
box(0.9,0.5,0.04,0x1a1d22,5,1.12,3.22); box(0.7,0.04,0.08,0x8a93a0,5,0.86,3.22);
plant(1.15,1.15,1.15); plant(8.85,1.15,1.15); plant(8.7,7.6,0.95);
box(3.2,1.7,0.28,0xf0eeea,5,0.85,0.2); sofa(2.15,7.5,2.3,Math.PI*0.5,0x4a5560);
// official portrait of President Tokayev (real photo, CC BY 4.0) + Kazakhstan flag
(function hangTokayev(){
  function frameFor(tex,w,h,deep){
    const g=new THREE.Group();
    const fw=w+0.1, fh=h+0.1;
    box(fw,fh,deep,0xc4a44a,0,0,0,g);           // gold frame
    box(w+0.04,h+0.04,deep*0.7,0xf4f1ea,0,0,deep*0.15,g); // mat
    if(tex){
      const photo=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));
      photo.position.z=deep*0.55+0.005; g.add(photo);
    } else {
      box(w,h,0.01,0x1a3350,0,0,deep*0.55,g);
    }
    return g;
  }
  function placeFrames(tex){
    // wall frame, facing into the cabinet (visible in 3D)
    const wall=frameFor(tex,0.84,1.12,0.06);
    wall.position.set(5,2.22,0.38); scene.add(wall);
    // plaque
    const pl=canvasTex(512,96,(g,w,h)=>{
      g.fillStyle='#c4a44a'; g.fillRect(0,0,w,h);
      g.fillStyle='#3a2a10'; g.font='bold 28px sans-serif'; g.textAlign='center'; g.textBaseline='middle';
      g.fillText('Касым-Жомарт Токаев, Президент РК',w/2,h/2-12);
      g.font='18px sans-serif'; g.fillText('Фото: S. Filippov / European Commission, CC BY 4.0',w/2,h/2+18);
    });
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1.05,0.2),new THREE.MeshBasicMaterial({map:pl.t}));
    plaque.position.set(5,1.52,0.42); scene.add(plaque);
    // standing frame on the desk — face tilted up so the photo is visible in 2D (top view)
    const desk=frameFor(tex,0.42,0.56,0.04);
    desk.position.set(6.35,1.12,3.15);
    desk.rotation.order='YXZ'; desk.rotation.y=-0.35; desk.rotation.x=-1.05;
    scene.add(desk);
  }
  const loader=new THREE.TextureLoader();
  loader.load('assets/tokayev-portrait.jpg',tex=>{
    tex.anisotropy=4;
    if('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace=THREE.SRGBColorSpace;
    else if(THREE.sRGBEncoding) tex.encoding=THREE.sRGBEncoding;
    placeFrames(tex);
  },undefined,()=>placeFrames(null));
  // Kazakhstan flag on a stand (drawn, not a generated likeness)
  const flg=canvasTex(512,256,(g,w,h)=>{
    g.fillStyle='#00AFCA'; g.fillRect(0,0,w,h);
    const cx=w*0.36, cy=h*0.46, R=36;
    g.fillStyle='#FEC50C';
    g.beginPath();
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16-Math.PI/2, r=i%2?R*0.55:R;
      const x=cx+Math.cos(a)*r, y=cy-14+Math.sin(a)*r;
      if(i===0)g.moveTo(x,y); else g.lineTo(x,y);
    }
    g.closePath(); g.fill();
    g.beginPath(); g.arc(cx,cy-14,16,0,Math.PI*2); g.fill();
    // stylised golden eagle
    g.beginPath();
    g.moveTo(cx,cy+8); g.quadraticCurveTo(cx-50,cy+28,cx-20,cy+4);
    g.quadraticCurveTo(cx-8,cy-2,cx,cy+6);
    g.quadraticCurveTo(cx+8,cy-2,cx+20,cy+4);
    g.quadraticCurveTo(cx+50,cy+28,cx,cy+8);
    g.fill();
    g.beginPath(); g.moveTo(cx,cy+6); g.lineTo(cx-6,cy+22); g.lineTo(cx,cy+16); g.lineTo(cx+6,cy+22); g.closePath(); g.fill();
  });
  const pole=cyl(0.03,0.03,2.2,0xc4a44a,1.25,1.1,1.55);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(1.15,0.58),new THREE.MeshPhongMaterial({map:flg.t,side:THREE.DoubleSide,shininess:12}));
  flag.position.set(1.25+0.58,1.85,1.55); scene.add(flag);
  cyl(0.12,0.12,0.06,0x8a93a0,1.25,0.03,1.55);
})();
// reception
box(3.8,0.06,1.15,0xf7f3ec,5,1.08,25); box(3.7,0.96,0.95,0xf2f4f6,5,0.54,25);
sofa(2,28.6,2.2,Math.PI,0x3d5a73); sofa(8,28.6,2.2,Math.PI,0x3d5a73); plant(0.8,23,1.05); plant(9.3,23,1.05); plant(5,28.8,0.85);
{const t=canvasTex(1024,256,(g,w,h)=>{g.fillStyle='#14212e';g.fillRect(0,0,w,h);g.fillStyle='#ffd77a';g.font='bold 92px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Офис моих ботов',w/2,h/2);});
 const m=new THREE.Mesh(new THREE.PlaneGeometry(3.6,0.9),new THREE.MeshBasicMaterial({map:t.t})); m.position.set(5,2.0,22.6); scene.add(m);}
// meeting room
box(4.2,0.06,1.7,0xf3efe8,5,0.76,15.5); box(4.0,0.64,1.5,0xffffff,5,0.38,15.5);
for(let i=0;i<3;i++){chair(3.6+i*1.4,14.2,0);chair(3.6+i*1.4,16.8,Math.PI);} plant(1,11.5,1.05); plant(9,19.5,1.05);
// lounge
sofa(35,20,3,Math.PI*0.5,0x4e6e5c); sofa(41,20,3,-Math.PI*0.5,0x4e6e5c); box(1.7,0.08,1.05,0xf3efe8,38,0.42,20); box(1.5,0.32,0.9,0xffffff,38,0.2,20); cyl(0.22,0.22,1.15,0xb9d4ea,43,0.58,16); plant(33,29,1.1); plant(43,29,1.1); plant(33,16,1); plant(42.5,17,0.85);
sofa(38,27,3,0,0x6a5340);
// namazkhana extras: shoe rack near door, book shelf
box(0.4,0.5,1.6,0x6b4a2b,31.5,0.25,8.8); box(1.6,1.2,0.35,0x6b4a2b,34,0.6,12.7);

// ---------- departments & desks ----------
const DEPTS={
 pu:{name:'Power Up',color:0xf5a623,x0:13,z0:5},
 fin:{name:'Финансы и кредиты',color:0x2e86de,x0:22,z0:5},
 kz:{name:'KAZSAFETY',color:0xe74c3c,x0:13,z0:14},
 trip:{name:'Поездки',color:0x16a085,x0:22,z0:14},
 me:{name:'Личное',color:0x9b59b6,x0:13,z0:23},
 edu:{name:'Обучение и маркетинг',color:0xd35400,x0:22,z0:23},
 dir:{name:'Директор',color:0xd4af37}
};
const hex=c=>'#'+c.toString(16).padStart(6,'0');
for(const k in DEPTS){const D=DEPTS[k]; if(D.x0===undefined) continue; const zc=D.z0+2.5;
  box(7.2,0.05,1.6,0xf6f3ed,D.x0+3.5,0.76,zc); box(7.0,0.68,1.35,0xffffff,D.x0+3.5,0.36,zc);
  box(7.2,0.03,0.05,D.color,D.x0+3.5,0.80,zc-0.8); box(7.2,0.03,0.05,D.color,D.x0+3.5,0.80,zc+0.8);
}
// light glass partitions between open-office bays
glassWall(20.4,4.2,20.4,11.2,2.15); glassWall(20.4,13.2,20.4,20.2,2.15); glassWall(20.4,22.2,20.4,29.0,2.15);
glassWall(12.2,12.4,29.6,12.4,2.15); glassWall(12.2,21.4,29.6,21.4,2.15);

// ---------- humanoid (same joint layout so namaz poses stay correct) ----------
const SKIN=0xe2b48a, PANTS=0x2a3140;
function jnt(r,c,parent,x,y,z){const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),mat(c)); if(x||y||z)m.position.set(x||0,y||0,z||0); (parent||scene).add(m); return m;}
function bone(r,h,c,parent,y){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.92,h,10),mat(c)); m.position.y=y; (parent||scene).add(m); return m;}
function makeHuman(color){
  const root=new THREE.Group(); const pelvis=new THREE.Group(); root.add(pelvis);
  // hips / pelvis
  const hips=new THREE.Mesh(new THREE.SphereGeometry(0.13,10,8),mat(PANTS)); hips.scale.set(1.35,0.7,0.9); pelvis.add(hips);
  box(0.34,0.16,0.2,PANTS,0,0.02,0,pelvis);
  const spine=new THREE.Group(); pelvis.add(spine);
  // abdomen + chest (torso)
  const belly=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.17,0.26,10),mat(color)); belly.position.set(0,0.16,0); spine.add(belly);
  const chest=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,8),mat(color)); chest.scale.set(1.15,0.85,0.72); chest.position.set(0,0.40,0.01); spine.add(chest);
  // neck
  bone(0.055,0.12,SKIN,spine,0.58);
  const head=new THREE.Group(); head.position.set(0,0.64,0); head.rotation.order='YXZ'; spine.add(head);
  const cranium=new THREE.Mesh(new THREE.SphereGeometry(0.155,14,12),mat(SKIN)); cranium.scale.set(0.95,1.08,1.0); cranium.position.set(0,0.16,0.01); head.add(cranium);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,8,0,Math.PI*2,0,Math.PI/2.15),mat(0xf4f6f8)); cap.position.set(0,0.18,0); head.add(cap);
  jnt(0.028,0x1a1a1a,head,0.055,0.18,0.13); jnt(0.028,0x1a1a1a,head,-0.055,0.18,0.13);
  // ears
  jnt(0.03,SKIN,head,0.145,0.15,0); jnt(0.03,SKIN,head,-0.145,0.15,0);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(0.03,8,6),mat(0xd09a70)); nose.scale.set(0.7,0.9,1.3); nose.position.set(0,0.13,0.15); head.add(nose);
  box(0.16,0.025,0.07,0xffffff,0,0.28,0.1,head); // cap mark, visible from above
  const arm=(sx)=>{
    const sh=new THREE.Group(); sh.position.set(0.27*sx,0.56,0); spine.add(sh);
    jnt(0.075,color,sh,0,0,0);
    bone(0.055,0.28,color,sh,-0.15);
    const el=new THREE.Group(); el.position.set(0,-0.3,0); sh.add(el);
    jnt(0.05,SKIN,el,0,0,0);
    bone(0.045,0.26,color,el,-0.135);
    jnt(0.042,SKIN,el,0,-0.28,0); // hand
    return {sh,el};
  };
  const leg=(sx)=>{
    const hp=new THREE.Group(); hp.position.set(0.1*sx,-0.03,0); pelvis.add(hp);
    jnt(0.08,PANTS,hp,0,0,0);
    bone(0.07,0.42,PANTS,hp,-0.225);
    const kn=new THREE.Group(); kn.position.set(0,-0.45,0); hp.add(kn);
    jnt(0.06,PANTS,kn,0,0,0);
    bone(0.058,0.4,PANTS,kn,-0.21);
    // shoe
    const shoe=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.07,0.26),mat(0x1c1c1c)); shoe.position.set(0,-0.43,0.06); kn.add(shoe);
    return {hp,kn};
  };
  const L=arm(1), R=arm(-1), LL=leg(1), RL=leg(-1);
  const mushaf=new THREE.Group(); box(0.3,0.03,0.22,0x135e3a,0,0,0,mushaf); box(0.27,0.02,0.2,0xfaf6e8,0,0.025,0,mushaf); box(0.02,0.035,0.22,0xd4af37,0,0.03,0,mushaf);
  mushaf.position.set(0,0.95,0.42); mushaf.rotation.x=-0.7; mushaf.visible=false; root.add(mushaf);
  return {root,pelvis,spine,head,L,R,LL,RL,mushaf};
}
const BASE={py:0.92,pz:0,sp:0,hx:0,hy:0,lsx:0,rsx:0,ao:0.08,le:0,re:0,lh:0,rh:0,lk:0,rk:0};
const POSES={
 stand:{},
 fold:{lsx:-0.35,rsx:-0.35,le:-1.45,re:-1.45,ao:-0.12,hx:0.15},
 takbir:{lsx:-0.25,rsx:-0.25,ao:0.45,le:-2.55,re:-2.55},
 ruku:{sp:1.52,pz:-0.12,lsx:-0.98,rsx:-0.98,ao:0.12,hx:0.05},
 sujud:{py:0.52,pz:0,lh:0.05,rh:0.05,lk:1.62,rk:1.62,sp:2.05,hx:-0.1,lsx:-2.75,rsx:-2.75,ao:0.38,le:0.35,re:0.35},
 sit:{py:0.27,lh:-1.35,rh:-1.35,lk:2.92,rk:2.92,lsx:-0.55,rsx:-0.55,le:-0.75,re:-0.75,ao:0.05},
 salamR:{py:0.27,lh:-1.35,rh:-1.35,lk:2.92,rk:2.92,lsx:-0.55,rsx:-0.55,le:-0.75,re:-0.75,hy:-1.15},
 salamL:{py:0.27,lh:-1.35,rh:-1.35,lk:2.92,rk:2.92,lsx:-0.55,rsx:-0.55,le:-0.75,re:-0.75,hy:1.15},
 dua:{py:0.27,lh:-1.35,rh:-1.35,lk:2.92,rk:2.92,lsx:-1.05,rsx:-1.05,le:-0.85,re:-0.85,ao:0.12,hx:0.2},
 wipe:{py:0.27,lh:-1.35,rh:-1.35,lk:2.92,rk:2.92,lsx:-0.55,rsx:-0.55,le:-2.35,re:-2.35,ao:0.1},
 chair:{py:0.52,lh:-1.57,rh:-1.57,lk:1.57,rk:1.57,lsx:-0.6,rsx:-0.6,le:-0.9,re:-0.9},
 read:{py:0.52,lh:-1.57,rh:-1.57,lk:1.57,rk:1.57,lsx:-0.5,rsx:-0.5,le:-1.2,re:-1.2,ao:0.02,hx:0.4},
};
for(const k in POSES) POSES[k]=Object.assign({},BASE,POSES[k]);
function applyPose(h,P){
  h.pelvis.position.set(0,P.py,P.pz); h.spine.rotation.x=P.sp; h.head.rotation.set(P.hx,P.hy,0);
  h.L.sh.rotation.set(P.lsx,0,P.ao); h.R.sh.rotation.set(P.rsx,0,-P.ao); h.L.el.rotation.x=P.le; h.R.el.rotation.x=P.re;
  h.LL.hp.rotation.x=P.lh; h.RL.hp.rotation.x=P.rh; h.LL.kn.rotation.x=P.lk; h.RL.kn.rotation.x=P.rk;
}

// ---------- bots ----------
const labelsEl=document.getElementById('labels');
const bots=[]; const pickables=[];
const deptCount={};
for(const name of Object.keys(BOTDATA)){
  const [dept,role,tasks]=BOTDATA[name]; const D=DEPTS[dept];
  const h=makeHuman(D.color);
  const b={name,dept,role,tasks,h,P:Object.assign({},POSES.chair),pose:'chair',x:0,z:0,yaw:0,state:'free',task:'',timer:0,path:[],walkPh:0,lastAyah:null,liveState:'idle',liveTask:'',liveAt:null};
  if(dept==='dir'){b.seat={x:5,z:2.6,yaw:0}; b.place='Кабинет директора'; b.director=true;}
  else if(name==='Календарь'){b.seat={x:5,z:24.25,yaw:0}; b.place='Ресепшн'; b.reception=true;}
  else { const i=deptCount[dept]=(deptCount[dept]||0); deptCount[dept]++; const zc=D.z0+2.5, col=i%4, rowA=i<4;
    b.seat={x:D.x0+0.95+col*1.7, z:rowA?zc-1.15:zc+1.15, yaw:rowA?0:Math.PI}; b.aisleZ=rowA?D.z0+0.3:D.z0+4.7; b.place=D.name+' · место '+(i+1);
    // monitor
    const mz=rowA?zc-0.35:zc+0.35; box(0.62,0.36,0.03,0x1a1d22,b.seat.x,1.05,mz); box(0.06,0.22,0.06,0x8a93a0,b.seat.x,0.84,mz); box(0.28,0.02,0.12,0x8a93a0,b.seat.x,0.79,mz);
  }
  chair(b.seat.x+Math.sin(b.seat.yaw)*-0.05,b.seat.z+Math.cos(b.seat.yaw)*-0.05,b.seat.yaw);
  b.x=b.seat.x; b.z=b.seat.z; b.yaw=b.seat.yaw;
  h.root.position.set(b.x,0,b.z); h.root.rotation.y=b.yaw; scene.add(h.root);
  h.root.traverse(o=>{if(o.isMesh){o.userData.bot=b; pickables.push(o);}});
  applyPose(h,b.P);
  const el=document.createElement('div'); el.className='lbl'+(b.director?' dir':''); el.style.borderLeftColor=hex(D.color); el.textContent=(b.director?'👔 ':'')+name; el.onclick=()=>focusBot(b); labelsEl.appendChild(el); b.el=el;
  bots.push(b);
}
const byName=n=>bots.find(b=>b.name===n);
// zone labels (HTML)
const ZONES=[{t:'Кабинет директора',x:5,z:8.3},{t:'Ресепшн',x:5,z:22.9},{t:'Доска задач',x:21,z:1.2,y:4.3},{t:'Намазхана',x:36,z:12.3},{t:'Переговорная',x:5,z:12},{t:'Зона отдыха',x:38,z:17},{t:'Михраб · кыбла',x:43.3,z:0.7,y:3.75}];
for(const k in DEPTS){const D=DEPTS[k]; if(D.x0!==undefined) ZONES.push({t:D.name,x:D.x0+3.5,z:D.z0+2.5,y:1.3,c:hex(D.color)});}
for(const z of ZONES){const e=document.createElement('div');e.className='zone';e.textContent=z.t; if(z.c)e.style.color=z.c; labelsEl.appendChild(e); z.el=e;}
const imamEl=document.createElement('div'); imamEl.className='imam'; imamEl.style.display='none'; labelsEl.appendChild(imamEl);

// qibla lines
const qMat=new THREE.LineDashedMaterial({color:0xffd23f,dashSize:0.25,gapSize:0.15});
const qLines=[]; for(let i=0;i<16;i++){const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]); const l=new THREE.Line(g,qMat); l.visible=false; scene.add(l); qLines.push(l);}

// ---------- simulation ----------
let simMs=Date.now(), speed=1, prayer=null;
function setSpeed(s){speed=s; document.getElementById('speed').value=String(s);}
document.getElementById('speed').onchange=e=>setSpeed(+e.target.value);

function pathTo(b,spot){const p=[{x:b.seat.x,z:b.aisleZ},{x:30.3,z:b.aisleZ},{x:30.3,z:11.5},{x:31.9,z:11.5},{x:spot.x,z:spot.z}]; return p;}
function pathBack(b){return [{x:31.9,z:11.5},{x:30.3,z:11.5},{x:30.3,z:b.aisleZ},{x:b.seat.x,z:b.aisleZ},{x:b.seat.x,z:b.seat.z}];}

function startPrayer(key){
  if(prayer) endPrayer(true);
  const cand=bots.filter(b=>!b.director&&!b.reception&&!b.nafl);
  const free=cand.filter(b=>b.state==='free'), busy=cand.filter(b=>b.state!=='free');
  const group=free.concat(busy).slice(0,9);
  prayer={key,name:PRAYERS[key].name,steps:buildSteps(key),phase:'gather',idx:0,t:0,group,gt:0};
  group.forEach((b,i)=>{b.spot=SPOTS[i]; b.prevState=b.state; b.state='toPray'; b.path=pathTo(b,b.spot); b.h.mushaf.visible=false;});
  document.getElementById('stopBtn').style.display='';
}
function snapToSpots(){ if(!prayer) return; prayer.group.forEach(b=>{b.x=b.spot.x;b.z=b.spot.z;b.path=[];b.state='pray';}); prayer.phase='pray'; }
function endPrayer(instant){
  if(!prayer) return;
  for(const b of prayer.group){ b.state=b.prevState==='free'?'free':'work'; if(instant){b.x=b.seat.x;b.z=b.seat.z;b.yaw=b.seat.yaw;b.path=[];b.returning=false;} else {b.path=pathBack(b); b.returning=true;} }
  prayer=null; document.getElementById('stopBtn').style.display='none';
}
function curStep(){return prayer&&prayer.phase==='pray'?prayer.steps[prayer.idx]:null;}
function prayerStatus(){
  if(!prayer) return '';
  if(prayer.phase==='gather') return prayer.name+' · сбор на намаз (икамат)';
  const s=curStep(); if(!s) return '';
  if(s.after==='tasbih') return 'Тасбихат: '+tasbihText(prayer.t);
  if(s.after) return s.label;
  return prayer.name+' · '+s.type+' · ракаат '+s.r+' из '+s.n+' · '+s.label;
}
function fmtLiveAt(iso){
  if(!iso) return '';
  const d=new Date(iso); if(isNaN(d)) return '';
  const p=aParts(d.getTime());
  return pad(p.hh)+':'+pad(p.mi)+' '+pad(p.d)+'.'+pad(p.m);
}
function botStatus(b){
  if(b.nafl) return naflBotStatus(b);
  if(b.state==='pray') return prayerStatus()+(prayer&&b===prayer.group[0]?' (имам)':'');
  if(b.state==='toPray') return (prayer?prayer.name:'Намаз')+' · идёт в намазхану';
  if(b.returning) return 'Возвращается на рабочее место';
  const when=b.liveAt?(' · был активен '+fmtLiveAt(b.liveAt)):'';
  if(b.liveState==='working'||b.state==='work') return 'В работе'+(b.liveTask||b.task?': '+(b.liveTask||b.task):'')+when;
  return 'Ожидает'+when;
}
// ---------- nafl prayer (individual, no imam, no adhan/iqama) ----------
const naflUI={msg:'',msgT:0};
function isFreeForNafl(b){return !b.director&&!b.reception&&!b.nafl&&b.state==='free'&&!b.path.length&&!b.returning&&!(prayer&&prayer.group.includes(b));}
function naflBots(){return bots.filter(b=>b.nafl);}
function sendNafl(want){
  want=want||7;
  const used=new Set(naflBots().map(b=>b.nafl.spot));
  const spots=NAFL_SPOTS.filter(s=>!used.has(s));
  const free=bots.filter(isFreeForNafl);
  const n=Math.min(want,free.length,spots.length);
  const sent=free.slice(0,n);
  sent.forEach((b,i)=>{b.nafl={spot:spots[i],phase:'walk',steps:buildNaflSteps(),idx:0,t:0}; b.state='nafl'; b.path=pathTo(b,spots[i]); b.h.mushaf.visible=false;});
  let msg;
  if(n===want) msg='🕌 На нафиль-намаз (2 ракаата) отправлено '+n+' свободных ботов: '+sent.map(b=>b.name).join(', ');
  else if(!spots.length) msg='Все '+NAFL_SPOTS.length+' ковриков для нафиля заняты — новые боты пойдут после салама';
  else if(n===0) msg='Сейчас нет свободных ботов — на нафиль-намаз никто не отправлен';
  else msg='⚠️ Свободных '+(spots.length<free.length?'мест на коврах':'ботов')+' только '+n+' из '+want+' — на нафиль-намаз отправлено '+n+': '+sent.map(b=>b.name).join(', ');
  showToast(msg); naflUI.msg=msg;
  return {sent:n,want,names:sent.map(b=>b.name)};
}
function naflStep(b){return b.nafl&&b.nafl.phase==='pray'?b.nafl.steps[b.nafl.idx]:null;}
function naflBotStatus(b){
  const N=b.nafl; if(N.phase==='walk') return NAFL_STATUS+' · идёт в намазхану';
  if(N.phase==='stand') return NAFL_STATUS+' · на коврике, лицом к кибле';
  const s=naflStep(b); return NAFL_STATUS+' · ракаат '+s.r+' из 2 · '+s.label;
}
function finishNafl(b){b.nafl=null; b.state='free'; b.timer=60+Math.random()*180; b.path=pathBack(b); b.returning=true;}
function simulateNafl(dt){
  for(const b of bots){ const N=b.nafl; if(!N) continue;
    if(N.phase==='walk'&&!b.path.length){N.phase='stand'; N.t=0;}
    else if(N.phase==='stand'){N.t+=dt; if(N.t>=1){N.phase='pray'; N.t=0; N.idx=0;}}
    else if(N.phase==='pray'){N.t+=dt; while(b.nafl&&N.t>=N.steps[N.idx].dur){N.t-=N.steps[N.idx].dur; N.idx++; if(N.idx>=N.steps.length) finishNafl(b);} }
  }
}
function naflSeek(label,stagger){ // test hook: put every nafl bot on its rug at the given step
  const list=naflBots(); list.forEach((b,i)=>{const N=b.nafl; b.x=N.spot.x; b.z=N.spot.z; b.path=[]; N.phase='pray'; let k=N.steps.findIndex(s=>s.label===label); if(k<0) k=0; N.idx=Math.min(N.steps.length-1,k+(stagger?i%3:0)); N.t=0;});
  snapPoses(); return list.length; }
let toastTimer=null;
function showToast(t){const el=document.getElementById('toast'); if(!el) return; el.textContent=t; el.style.display='block'; clearTimeout(toastTimer); toastTimer=setTimeout(()=>{el.style.display='none';},9000);}
document.getElementById('naflBtn').onclick=()=>sendNafl(7);
function seekStep(match){ if(!prayer) return false; snapToSpots(); const i=prayer.steps.findIndex(s=>typeof match==='function'?match(s):(s.label===match||prayer.name+' '+s.label===match)); if(i<0) return false; prayer.idx=i; prayer.t=0; snapPoses(); return true; }
let snapNext=false; function snapPoses(){snapNext=true;}

let lastTrig=simMs;
function simulate(dtReal){
  const dt=dtReal*speed; const prev=simMs; simMs+=dt*1000;
  // scheduled prayers
  if(!prayer){ for(const day of [0,1]) for(const e of scheduleFor(prev+day*864e5)) if(e.pray&&e.ms>prev&&e.ms<=simMs){startPrayer(e.key);break;} }
  // movement only — work/idle come from the live status feed, never invented here
  for(const b of bots){
    if(b.path.length){ const sp=1.4*dt; let rem=sp; while(rem>0&&b.path.length){const t=b.path[0], dx=t.x-b.x, dz=t.z-b.z, d=Math.hypot(dx,dz); if(d<1e-4){b.path.shift();continue;} b.yaw=Math.atan2(dx,dz); if(d<=rem){b.x=t.x;b.z=t.z;rem-=d;b.path.shift();} else {b.x+=dx/d*rem;b.z+=dz/d*rem;rem=0;}}
      b.walkPh+=dt*7; if(!b.path.length){ if(b.state==='toPray') b.state='atSpot'; if(b.returning){b.returning=false; b.yaw=b.seat.yaw;} } }
  }
  simulateNafl(dt);
  // prayer phases
  if(prayer){
    if(prayer.phase==='gather'){ prayer.gt+=dt; const all=prayer.group.every(b=>b.state==='atSpot'); if(all||prayer.gt>120){snapToSpots();} }
    else if(prayer.phase==='pray'){ prayer.t+=dt; while(prayer&&prayer.t>=prayer.steps[prayer.idx].dur){ prayer.t-=prayer.steps[prayer.idx].dur; prayer.idx++; if(prayer.idx>=prayer.steps.length){endPrayer(false);} } }
  }
}

// ---------- per-frame visuals ----------
const _v=new THREE.Vector3();
function lerpPose(P,T,k){for(const key in T) P[key]+= (T[key]-P[key])*k;}
function updateBots(dtReal){
  const k=snapNext?1:1-Math.exp(-dtReal*7*Math.max(1,Math.sqrt(speed)));
  const step=curStep();
  bots.forEach(b=>{
    let target, walking=b.path.length>0;
    if(walking) target=POSES.stand;
    else if(b.state==='pray'&&step) target=POSES[step.pose];
    else if(b.state==='atSpot') target=POSES.stand;
    else if(b.nafl){const ns=naflStep(b); target=ns?POSES[ns.pose]:POSES.stand;}
    else target=POSES.chair;
    lerpPose(b.P,target,k);
    const P=Object.assign({},b.P);
    if(walking){const s=Math.sin(b.walkPh); P.lh=0.5*s; P.rh=-0.5*s; P.lk=Math.max(0,-s)*0.7; P.rk=Math.max(0,s)*0.7; P.lsx=-0.4*s; P.rsx=0.4*s; P.le=-0.2;P.re=-0.2;}
    else if(target===POSES.chair&&b.state==='work'){const s=Math.sin(performance.now()/120+b.x*3); P.le+=0.08*s; P.re-=0.08*s;}
    applyPose(b.h,P);
    // facing: at prayer spot -> the same qibla direction for everyone (not toward the imam)
    if((b.state==='pray'||b.state==='atSpot'||b.nafl)&&!walking) b.yaw=QIBLA_YAW;
    else if(!walking&&!b.returning&&(b.state==='work'||b.state==='free')&&b.x===b.seat.x&&b.z===b.seat.z) b.yaw=b.seat.yaw;
    b.h.root.position.set(b.x,0,b.z); b.h.root.rotation.y=b.yaw;
    b.h.mushaf.visible=(target===POSES.read);
  });
  snapNext=false;
  // qibla lines
  const show=document.getElementById('qlines').checked && prayer && prayer.phase==='pray';
  const nl=naflBots().filter(b=>b.nafl.phase!=='walk'); const showN=document.getElementById('qlines').checked;
  qLines.forEach((l,i)=>{const b=i<9?(prayer&&prayer.group[i]):nl[i-9]; if((i<9?show:showN)&&b){const a=l.geometry.attributes.position; a.setXYZ(0,b.x,0.06,b.z); a.setXYZ(1,b.x+AX.x*2.2,0.06,b.z+AX.z*2.2); a.needsUpdate=true; l.computeLineDistances(); l.visible=true;} else l.visible=false;});
}

// ---------- cameras & controls ----------
const ORBIT0={az:-0.45,el:0.95,dist:44,tx:22,tz:15};
const TOP0={cx:22,cz:15,h:17};
const ZLIM={dmin:5,dmax:120,hmin:3,hmax:40};
function camera(){return mode==='3d'?persp:ortho;}
function resize(){const r=view.getBoundingClientRect(); renderer.setSize(r.width,r.height,false); persp.aspect=r.width/Math.max(1,r.height); persp.updateProjectionMatrix(); updateOrtho();}
function updateOrtho(){const r=view.getBoundingClientRect(); const a=r.width/Math.max(1,r.height); ortho.left=-topv.h*a; ortho.right=topv.h*a; ortho.top=topv.h; ortho.bottom=-topv.h; ortho.updateProjectionMatrix();}
function updateCams(){
  const o=orbit; persp.position.set(o.tx+o.dist*Math.cos(o.el)*Math.sin(o.az), o.dist*Math.sin(o.el), o.tz+o.dist*Math.cos(o.el)*Math.cos(o.az)); persp.lookAt(o.tx,0.5,o.tz);
  ortho.position.set(topv.cx,80,topv.cz); ortho.up.set(0,0,-1); ortho.lookAt(topv.cx,0,topv.cz); updateOrtho();
}
function setView(m){mode=m; labelsEl.classList.toggle('topmode',m==='top'); document.getElementById('v3d').classList.toggle('on',m==='3d'); document.getElementById('vtop').classList.toggle('on',m==='top');}
document.getElementById('v3d').onclick=()=>setView('3d'); document.getElementById('vtop').onclick=()=>setView('top');
window.addEventListener('resize',resize);
const cvs=renderer.domElement; const ptrs=new Map(); let downPos=null, moved=0, pinch0=0, pinchMid=null;
const ray=new THREE.Raycaster();
const _plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const _hit=new THREE.Vector3();
function groundPoint(cx,cy){
  const r=view.getBoundingClientRect();
  const v=new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);
  updateCams();
  ray.setFromCamera(v,camera());
  return ray.ray.intersectPlane(_plane,_hit)?_hit.clone():null;
}
function zoom(f,cx,cy){
  stopFly();
  const p0=(cx!=null&&cy!=null)?groundPoint(cx,cy):null;
  if(mode==='3d') orbit.dist=Math.min(ZLIM.dmax,Math.max(ZLIM.dmin,orbit.dist*f));
  else topv.h=Math.min(ZLIM.hmax,Math.max(ZLIM.hmin,topv.h*f));
  updateCams();
  if(p0){
    const p1=groundPoint(cx,cy);
    if(p1){
      if(mode==='3d'){orbit.tx+=p0.x-p1.x; orbit.tz+=p0.z-p1.z;}
      else {topv.cx+=p0.x-p1.x; topv.cz+=p0.z-p1.z;}
      updateCams();
    }
  }
}
function panBy(dx,dy){
  if(dx||dy) stopFly();
  if(mode==='3d'){
    const s=orbit.dist*0.0015;
    orbit.tx-=(dx*Math.cos(orbit.az)+dy*Math.sin(orbit.az))*s;
    orbit.tz-=(-dx*Math.sin(orbit.az)+dy*Math.cos(orbit.az))*s;
  } else {
    const r=view.getBoundingClientRect(); const s=2*topv.h/r.height;
    topv.cx-=dx*s; topv.cz-=dy*s;
  }
}
function zoomStep(dir){
  const r=view.getBoundingClientRect();
  zoom(Math.pow(1.25,dir), r.left+r.width/2, r.top+r.height/2);
}
let camAnim=null;
function stopFly(){camAnim=null;}
function lerpNum(a,b,e){return a+(b-a)*e;}
function tickCamAnim(dt){
  if(!camAnim) return;
  camAnim.t+=dt; const u=Math.min(1,camAnim.t/camAnim.dur); const e=u*u*(3-2*u);
  const A=camAnim.from, B=camAnim.to;
  if(camAnim.kind==='3d'){ orbit.az=lerpNum(A.az,B.az,e); orbit.el=lerpNum(A.el,B.el,e); orbit.dist=lerpNum(A.dist,B.dist,e); orbit.tx=lerpNum(A.tx,B.tx,e); orbit.tz=lerpNum(A.tz,B.tz,e); }
  else { topv.cx=lerpNum(A.cx,B.cx,e); topv.cz=lerpNum(A.cz,B.cz,e); topv.h=lerpNum(A.h,B.h,e); }
  if(u>=1) camAnim=null;
}
function flyTo(x,z){
  if(mode==='3d') camAnim={kind:'3d',t:0,dur:0.85,from:{az:orbit.az,el:orbit.el,dist:orbit.dist,tx:orbit.tx,tz:orbit.tz},to:{az:orbit.az,el:0.52,dist:6.2,tx:x,tz:z}};
  else camAnim={kind:'top',t:0,dur:0.85,from:{cx:topv.cx,cz:topv.cz,h:topv.h},to:{cx:x,cz:z,h:4.6}};
}
function focusBot(b){ if(!b) return; flyTo(b.x,b.z); openCard(b); }
function resetCam(){
  stopFly();
  if(mode==='3d') camAnim={kind:'3d',t:0,dur:0.7,from:{az:orbit.az,el:orbit.el,dist:orbit.dist,tx:orbit.tx,tz:orbit.tz},to:{az:ORBIT0.az,el:ORBIT0.el,dist:ORBIT0.dist,tx:ORBIT0.tx,tz:ORBIT0.tz}};
  else camAnim={kind:'top',t:0,dur:0.7,from:{cx:topv.cx,cz:topv.cz,h:topv.h},to:{cx:TOP0.cx,cz:TOP0.cz,h:TOP0.h}};
}
document.getElementById('zIn').onclick=()=>{stopFly(); zoomStep(-1);};
document.getElementById('zOut').onclick=()=>{stopFly(); zoomStep(1);};
document.getElementById('zReset').onclick=()=>resetCam();
cvs.addEventListener('contextmenu',e=>e.preventDefault());
cvs.addEventListener('pointerdown',e=>{
  try{cvs.setPointerCapture(e.pointerId);}catch(err){}
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button,shift:e.shiftKey});
  downPos={x:e.clientX,y:e.clientY}; moved=0;
  if(ptrs.size===2){const [a,c]=[...ptrs.values()]; pinch0=Math.hypot(a.x-c.x,a.y-c.y); pinchMid={x:(a.x+c.x)/2,y:(a.y+c.y)/2};}
});
cvs.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId); if(!p) return;
  const dx=e.clientX-p.x, dy=e.clientY-p.y; moved+=Math.abs(dx)+Math.abs(dy);
  if(ptrs.size===2){
    p.x=e.clientX; p.y=e.clientY;
    const [a,c]=[...ptrs.values()];
    const d=Math.hypot(a.x-c.x,a.y-c.y);
    const mid={x:(a.x+c.x)/2,y:(a.y+c.y)/2};
    if(pinch0>0) zoom(pinch0/d, mid.x, mid.y);
    if(pinchMid) panBy(mid.x-pinchMid.x, mid.y-pinchMid.y);
    pinch0=d; pinchMid=mid; return;
  }
  p.x=e.clientX; p.y=e.clientY;
  const pan=(p.b===2||p.b===1||p.shift);
  if(dx||dy) stopFly();
  if(mode==='3d'&&!pan){orbit.az-=dx*0.006; orbit.el=Math.min(1.5,Math.max(0.12,orbit.el+dy*0.005));}
  else panBy(dx,dy);
});
let lastTap={t:0,x:0,y:0};
cvs.addEventListener('pointerup',e=>{
  ptrs.delete(e.pointerId); if(ptrs.size<2){pinch0=0;pinchMid=null;}
  if(moved<6&&downPos){
    const now=performance.now();
    if(now-lastTap.t<350 && Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<22){ lastTap.t=0; resetCam(); }
    else { lastTap={t:now,x:e.clientX,y:e.clientY}; pick(e.clientX,e.clientY); }
  }
  downPos=null;
});
cvs.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId); if(ptrs.size<2){pinch0=0;pinchMid=null;}});
cvs.addEventListener('wheel',e=>{e.preventDefault(); zoom(Math.exp(e.deltaY*0.001), e.clientX, e.clientY);},{passive:false});
cvs.addEventListener('dblclick',e=>{e.preventDefault(); resetCam();});
function pick(cx,cy){const r=view.getBoundingClientRect(); const v=new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1); updateCams(); ray.setFromCamera(v,camera()); const hit=ray.intersectObjects(pickables,false)[0]; if(hit) focusBot(hit.object.userData.bot);}

// ---------- card ----------
let cardBot=null;
function openCard(b){cardBot=b; const D=DEPTS[b.dept]; document.getElementById('cName').textContent=b.name; const d=document.getElementById('cDept'); d.textContent=D.name; d.style.background=hex(D.color);
  document.getElementById('cRole').textContent=b.role; document.getElementById('cPlace').textContent=b.place; document.getElementById('cStatus').textContent=botStatus(b); document.getElementById('card').style.display='block';}
document.getElementById('cClose').onclick=()=>{cardBot=null;document.getElementById('card').style.display='none';};

// ---------- side panel & board ----------
function demoKey(){const n=nextPrayer(simMs); return n?n.key:'fajr';}
document.getElementById('demoBtn').onclick=()=>startPrayer(demoKey());
document.getElementById('demoPick').onchange=e=>{if(e.target.value){startPrayer(e.target.value); e.target.value='';}};
document.getElementById('stopBtn').onclick=()=>endPrayer(false);
function updatePanel(){
  const p=aParts(simMs); const DOW=['вс','пн','вт','ср','чт','пт','сб'];
  document.getElementById('clock').textContent='Астана '+pad(p.d)+'.'+pad(p.m)+' '+DOW[p.dow]+' '+pad(p.hh)+':'+pad(p.mi)+':'+pad(p.ss)+(speed>1?' ⏩'+speed+'×':'');
  document.getElementById('dateLine').textContent='Сегодня '+pad(p.d)+'.'+pad(p.m)+'.'+p.y+' · кибла из Астаны ≈ '+qiblaAzimuth().toFixed(0)+'° от севера (в офисе — угол михраба)';
  const sch=scheduleFor(simMs), nx=nextPrayer(simMs);
  document.getElementById('ptable').innerHTML=sch.map(e=>'<tr class="'+(nx&&e.ms===nx.ms?'next':(e.ms<simMs?'past':''))+'"><td>'+e.name+(e.pray?'':' <span class="small">(не намаз)</span>')+'</td><td style="text-align:right">'+fmtMs(e.ms)+'</td></tr>').join('');
  if(nx){const m=Math.max(0,Math.round((nx.ms-simMs)/60000)); document.getElementById('nextLine').textContent='Следующий: '+nx.name+' в '+fmtMs(nx.ms)+' (через '+Math.floor(m/60)+' ч '+(m%60)+' мин)'+(aParts(nx.ms).d!==p.d?' — завтра':'');}
  document.getElementById('demoBtn').textContent='Начать ближайший намаз сейчас (демо: '+(nx?nx.name:'')+')';
  const pb=document.getElementById('prayerBox');
  if(prayer){pb.style.display='block'; document.getElementById('pStatus').textContent=prayerStatus(); const im=prayer.group[0]; document.getElementById('pSub').textContent='Имам: '+im.name+' · джамаат: '+prayer.group.length+' ботов · шаг '+(prayer.phase==='pray'?(prayer.idx+1)+'/'+prayer.steps.length:'—');} else pb.style.display='none';
  const [s,a]=ayahOf(khatm.i); const pct=khatm.i/TOTAL_AYAT*100;
  document.getElementById('khatmTitle').textContent='Сура '+s+' «'+SURA[s-1]+'», аят '+a+'/'+AYAT[s-1]+' · '+pct.toFixed(2)+'%';
  document.getElementById('khatmBar').style.width=pct.toFixed(2)+'%';
  document.getElementById('khatmSub').textContent=(prayer?'Хатм на паузе — идёт намаз. ':'')+'Прочитано '+khatm.i+' из '+TOTAL_AYAT+' аятов (1:1 Аль-Фатиха → 114:6 Ан-Нас). Завершённых хатмов: '+khatm.done+'.';
  document.getElementById('tasks').innerHTML=bots.map(b=>'<div class="t '+(b.liveState==='working'||b.state==='work'?'work':'idle')+'"><span class="dot" style="background:'+hex(DEPTS[b.dept].color)+'"></span><span><b>'+b.name+'</b> — '+botStatus(b)+'</span></div>').join('');
  updateLiveStamp();
  const nb=naflBots(), nbox=document.getElementById('naflBox');
  if(nb.length){nbox.style.display='block'; document.getElementById('nStatus').textContent=NAFL_STATUS+' · совершают '+nb.length+' бот(ов), каждый отдельно, без имама';
    document.getElementById('nSub').innerHTML=nb.map(b=>'<div>• <b>'+b.name+'</b> — '+naflBotStatus(b).replace(NAFL_STATUS+' · ','')+'</div>').join('')+(naflUI.msg?'<div style="margin-top:4px;color:#ffd77a">'+naflUI.msg+'</div>':'');}
  else {nbox.style.display='none'; naflUI.msg='';}
  document.getElementById('naflBtn').title='Свободных сейчас: '+bots.filter(isFreeForNafl).length;
  if(cardBot) document.getElementById('cStatus').textContent=botStatus(cardBot);
  drawBoard(s,a,pct,0);
}
function drawBoard(s,a,pct,readers){
  const g=board.g, w=2048, h=512; g.fillStyle='#1c3a2c'; g.fillRect(0,0,w,h);
  g.fillStyle='#ffe9a8'; g.font='bold 54px sans-serif'; g.textAlign='left'; g.textBaseline='top'; g.fillText('БОТЫ · СЕЙЧАС',40,24);
  g.font='30px sans-serif'; g.fillStyle='#d8efe2';
  const work=bots.filter(b=>b.liveState==='working'||b.state==='work').slice(0,10);
  g.fillText('В работе ('+work.length+'):',40,100);
  work.forEach((b,i)=>{g.fillStyle=hex(DEPTS[b.dept].color); g.fillRect(40+(i>=5?560:0),148+(i%5)*64,14,40); g.fillStyle='#fff'; g.font='26px sans-serif'; g.fillText((b.name+' — '+(b.liveTask||b.task||'в работе')).slice(0,38),64+(i>=5?560:0),152+(i%5)*64);});
  if(!work.length){g.fillStyle='#9fb3c8'; g.font='26px sans-serif'; g.fillText('Сейчас никто не отмечен как «в работе»',40,160);}
  const x0=1200; g.fillStyle='#ffe9a8'; g.font='bold 48px sans-serif'; g.fillText('ОБЩИЙ ХАТМ',x0,24);
  g.font='bold 40px sans-serif'; g.fillStyle='#fff'; g.fillText('Сура '+s+' «'+SURA[s-1]+'»',x0,100); g.fillText('Аят '+a+' из '+AYAT[s-1],x0,152);
  g.fillStyle='#0d2219'; g.fillRect(x0,220,800,46); g.fillStyle='#7ed957'; g.fillRect(x0,220,800*pct/100,46);
  g.fillStyle='#fff'; g.font='bold 36px sans-serif'; g.fillText(pct.toFixed(2)+'%  ·  '+khatm.i+'/'+TOTAL_AYAT,x0,284);
  g.font='28px sans-serif'; g.fillStyle='#d8efe2'; g.fillText(prayer?'Пауза: идёт намаз':'Хатм — общая доска офиса',x0,340); g.fillText('Завершено хатмов: '+khatm.done,x0,385);
  if(prayer){g.fillStyle='#ffd77a'; g.font='bold 30px sans-serif'; g.fillText(prayerStatus().slice(0,52),x0,440);}
  else {const nn=bots.filter(b=>b.nafl).length; if(nn){g.fillStyle='#9fe8bf'; g.font='bold 30px sans-serif'; g.fillText(NAFL_STATUS+': '+nn+' ботов',x0,440);}}
  board.t.needsUpdate=true;
}

// ---------- labels projection ----------
function project(x,y,z,r){_v.set(x,y,z).project(camera()); if(_v.z>1) return null; return {x:(_v.x+1)/2*r.width,y:(1-_v.y)/2*r.height};}
function updateLabels(){
  const r=view.getBoundingClientRect(); const wp=new THREE.Vector3();
  for(const b of bots){ b.h.head.getWorldPosition(wp); const p=project(wp.x,wp.y+0.5,wp.z,r); if(!p){b.el.style.display='none';continue;} b.el.style.display=''; b.el.style.left=p.x+'px'; b.el.style.top=p.y+'px'; b.el.classList.toggle('pray',b.state==='pray'||!!(b.nafl&&b.nafl.phase!=='walk')); }
  for(const z of ZONES){const p=project(z.x,z.y||0.1,z.z,r); if(!p){z.el.style.display='none';continue;} z.el.style.display=''; z.el.style.left=p.x+'px'; z.el.style.top=p.y+'px';}
  if(prayer&&prayer.phase==='pray'){const im=prayer.group[0]; im.h.head.getWorldPosition(wp); const p=project(wp.x,Math.max(wp.y,1.2)+1.0,wp.z,r); if(p){imamEl.style.display=''; imamEl.style.left=p.x+'px'; imamEl.style.top=p.y+'px'; imamEl.textContent='🕌 '+prayerStatus();}} else imamEl.style.display='none';
}

// ---------- loop ----------
let liveStatus=null, liveFetchedAt=0;
let last=performance.now(), panelT=0, saveT=0;
function frame(now){
  const dt=Math.min(0.1,(now-last)/1000); last=now;
  simulate(dt); updateBots(dt); tickCamAnim(dt); updateCams();
  renderer.render(scene,camera()); updateLabels();
  panelT+=dt; if(panelT>0.25){panelT=0; updatePanel();}
  saveT+=dt; if(saveT>3){saveT=0; saveKhatm();}
  requestAnimationFrame(frame);
}
resize(); updatePanel(); requestAnimationFrame(frame);
window.addEventListener('beforeunload',saveKhatm);

// ---------- live status feed + auto update (http only) ----------
function applyLiveStatus(){
  const byName={};
  if(liveStatus&&liveStatus.agents){
    for(const a of liveStatus.agents){
      byName[a.name]=a;
      if(a.profile_name) byName[a.profile_name]=a;
      if(a.names) for(const n of a.names) byName[n]=a;
    }
  }
  for(const b of bots){
    if(b.state==='pray'||b.state==='toPray'||b.nafl||b.returning||b.path.length) continue;
    const a=byName[b.name];
    if(!a){ b.liveState='idle'; b.liveTask=''; b.liveAt=null; b.state='free'; b.task=''; continue; }
    b.liveState=a.state==='working'?'working':'idle';
    b.liveTask=a.task||'';
    b.liveAt=a.last_active||null;
    if(b.liveState==='working'){ b.state='work'; b.task=b.liveTask; }
    else { b.state='free'; b.task=''; }
  }
}
function updateLiveStamp(){
  const el=document.getElementById('liveStamp'); if(!el) return;
  if(!liveStatus||!liveStatus.updated_at){ el.textContent='обновлено — нет данных, все показаны как ожидающие'; el.className=''; return; }
  const d=new Date(liveStatus.updated_at); const p=aParts(isNaN(d)?Date.now():d.getTime());
  const age=Date.now()-(liveStatus.updated_ms||d.getTime()||0);
  const stale=age>15*60*1000;
  el.textContent='обновлено '+pad(p.hh)+':'+pad(p.mi)+(stale?' · данные устарели, цикл на сервере, возможно, остановлен':'');
  el.className=stale?'stale':'';
}
function loadStatus(){
  fetch('status.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
    if(!d||!d.agents) return;
    liveStatus=d; liveFetchedAt=Date.now(); applyLiveStatus(); updateLiveStamp(); updatePanel();
  }).catch(()=>{});
}
if(/^https?:$/.test(location.protocol)){
  loadStatus();
  setInterval(loadStatus,60000);
  setInterval(()=>{ fetch('version.txt?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():null).then(t=>{const v=parseInt(t,10); if(v&&v>BUILD) location.reload();}).catch(()=>{}); },60000);
}

// test / debug hooks
window.__office={BUILD,bots,sendNafl,naflSeek,NAFL_SPOTS,naflStatus:()=>naflBots().map(b=>b.name+': '+botStatus(b)),startPrayer,seekStep,snapToSpots,endPrayer,setView,setSpeed,openCard:n=>openCard(byName(n)),focusBot:n=>focusBot(byName(n)),orbit,topv,zoom,zoomStep,resetCam,flyTo,groundPoint,ZLIM,ORBIT0,TOP0,QIBLA_YAW,get liveStatus(){return liveStatus;},loadStatus,applyLiveStatus,
  get prayer(){return prayer;}, status:prayerStatus, SPOTS, MIHRAB, total:TOTAL_AYAT, schedule:()=>scheduleFor(simMs).map(e=>e.name+' '+fmtMs(e.ms)),
  setT:(t)=>{if(prayer)prayer.t=t;}, fmt:fmtMs};
})();
