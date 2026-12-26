"use strict";{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,L=document.documentElement.lang==='fr'?0:1;

// Anciens liens en « # » (décembre 2026) : ils mènent à la vraie page
const ROUTES={"home":["/","/en/"],"competitions":["/competitions/","/en/competitions/"],"editorial":["/series-editoriales/","/en/editorial-series/"],"pictures":["/series-editoriales/antoine-girard/","/en/editorial-series/antoine-girard/"],"excerpt":["/series-editoriales/antoine-girard/extrait/","/en/editorial-series/antoine-girard/excerpt/"],"work":["/travailler-ensemble/","/en/work-with-me/"],"about":["/a-propos/","/en/about/"],"mentions-legales":["/mentions-legales/","/en/legal-notice/"],"tba-5":["/competitions/tba-5-paris/","/en/competitions/tba-5-paris/"],"tab":["/competitions/tout-a-blocs-2026/","/en/competitions/tout-a-blocs-2026/"]};
const old=location.hash.slice(1);if(old!=='home'&&document.body.dataset.page==='home'&&Object.prototype.hasOwnProperty.call(ROUTES,old))location.replace(ROUTES[old][L]);

// Photos en plein écran
for(const box of $$('.gal')){const all=[...box.querySelectorAll('button')];
box.addEventListener('click',e=>{const a=e.target.closest('button');if(!a||!window.PhotoSwipe)return;
const p=new PhotoSwipe({index:all.indexOf(a),dataSource:all.map(b=>{const i=b.querySelector('img');return{src:i.getAttribute('src'),width:+i.getAttribute('width'),height:+i.getAttribute('height'),alt:i.alt,cap:i.dataset.cap}}),bgOpacity:1,showHideAnimationType:still?'none':'fade',padding:{top:52,bottom:56,left:8,right:8},...(L?{}:{closeTitle:'Fermer',zoomTitle:'Zoom',arrowPrevTitle:'Photo précédente',arrowNextTitle:'Photo suivante',errorMsg:"La photo n'a pas pu s'afficher."})});
p.on('uiRegister',()=>p.ui.registerElement({name:'cap',className:'pswp__cap',appendTo:'root',onInit:el=>p.on('change',()=>{el.textContent=p.currSlide.data.cap||''})}));p.on('change',()=>document.dispatchEvent(new CustomEvent('photo-vue',{detail:p.currSlide.data.src})));p.init()})}

// Protection : pas de clic droit, d'appui long ni de glisser-déposer sur les photos
for(const t of ['contextmenu','dragstart'])document.addEventListener(t,e=>{if(e.target.closest('img,.tile,.next,.row,.hero,.pswp'))e.preventDefault()});

const sheet=$('#sheet');

// Diaporama d'accueil
const hero=$('#hero');
if(hero){const S=JSON.parse(hero.dataset.slides),imgs=[hero.querySelector('img')];let cur=0,play=!still;
for(const[src,,pos]of S.slice(1)){const i=new Image;i.alt='';i.style.objectPosition=pos;i.dataset.src=src;hero.prepend(i);imgs.push(i)}
const load=i=>{const m=imgs[i%imgs.length];if(m.dataset.src){m.src=m.dataset.src;delete m.dataset.src}};
addEventListener('load',()=>setTimeout(()=>load(1),600));
$('#dots').innerHTML=S.map((_,i)=>`<button type="button" data-i="${i}" aria-label="Photo ${i+1}"></button>`).join('')+'<button type="button" id="pause"></button>';
const show=i=>{load(i);if(document.readyState==='complete')load(i+1);cur=i;imgs.forEach((m,j)=>m.classList.toggle('on',j===i));$$('#dots [data-i]').forEach((d,j)=>j===i?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));$('#hlink').href=S[i][1]};
const pb=()=>{$('#pause').textContent=play?'❚❚':'▶';$('#pause').setAttribute('aria-label',play?'Pause':['Lecture','Play'][L])};
$('#dots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='pause')play=!play;else{show(+b.dataset.i);play=false}pb()});
show(0);pb();setInterval(()=>{const n=(cur+1)%S.length;if(play&&!document.hidden&&!sheet.open){if(imgs[n].complete&&imgs[n].naturalWidth)show(n);else load(n)}},6000)}

// Menu
const menu=o=>{$('#top').classList.toggle('open',o);$('#burger').setAttribute('aria-expanded',o)};
$('#burger').onclick=()=>menu(!$('#top').classList.contains('open'));addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});addEventListener('pageshow',()=>menu(false));

// Contact
const val=i=>$('#'+i).value.trim(),type=()=>$('#f-type').selectedOptions[0].textContent;
const text=()=>{const n=val('f-name'),w=val('f-when'),m=val('f-msg');return[L?'Hi Gabin,':'Bonjour Gabin,',(L?'Project: ':'Projet : ')+type(),w&&(L?'Date and place: ':'Date et lieu : ')+w,m,n].filter(Boolean).join('\n\n')};
const links=()=>{const t=encodeURIComponent(text());$('#viaW').href='https://wa.me/33612446054?text='+t;$('#viaM').href=`mailto:contact.gabinphotos@gmail.com?subject=${encodeURIComponent(type())}&body=${t}`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-contact]');if(!b)return;menu(false);if(b.dataset.contact)$('#f-type').value=b.dataset.contact;links();$('#say').textContent='';if(sheet.showModal)sheet.showModal();else sheet.setAttribute('open','')});
$('#shx').onclick=()=>sheet.close?sheet.close():sheet.removeAttribute('open');sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
$('#form').addEventListener('input',links);$('#form').addEventListener('submit',e=>e.preventDefault());links();
$('#copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(text())}catch{ok=false}$('#say').textContent=ok?['Message copié. Collez-le dans Instagram ou votre e-mail.','Copied. Paste it into Instagram or your email.'][L]:['Copie bloquée par le navigateur.','Copy was blocked by the browser.'][L]};

// Le bouton flottant s'efface quand le pied de page est visible
new IntersectionObserver(([x])=>$('.float').style.visibility=x.isIntersecting?'hidden':'').observe($('#foot'));
}
