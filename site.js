"use strict";{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const DIM={"tab-1":[1920,1280],"tab-2":[1280,1920],"tab-3":[1280,1920],"tab-4":[1280,1920],"tab-5":[1280,1920],"tab-6":[1920,1280],"tab-7":[1280,1920],"tab-8":[1280,1920],"tab-9":[1280,1920],"tab-10":[1280,1920],"tba-1":[1920,1280],"tba-2":[1280,1920],"tba-3":[1280,1920],"tba-4":[1920,1280],"tba-5":[1920,1280],"tba-6":[1280,1920],"tba-7":[1280,1920],"tba-8":[1920,1280],"tba-9":[1920,1280],"tba-10":[1920,1280],"tba-11":[1280,1920],"tba-12":[1280,1920],"tba-13":[1920,1280],"tba-14":[1920,1280],"ag-1":[1280,1920],"ag-2":[1280,1920],"ag-3":[1280,1920],"ag-4":[1280,1920],"ag-5":[1920,1280],"ag-6":[1280,1920],"ag-7":[1280,1920],"ag-8":[1280,1920],"ag-9":[757,502],"w-1":[461,721],"w-2":[461,569],"w-3":[461,538],"w-4":[559,312],"w-5":[559,312]};
// Photos disponibles aussi en version légère (-m) pour les vignettes et les téléphones.
const MINI=new Set(/*MINI*/["ag-2", "ag-3", "ag-4", "ag-5", "ag-6", "ag-7", "ag-8", "tab-1", "tab-10", "tab-6", "tab-8", "tab-9", "tba-1", "tba-13", "tba-14", "tba-2", "tba-3", "tba-4", "tba-5", "tba-6", "tba-7", "tba-8"]);
// Galeries : l'ordre et le regroupement des photos se changent ici.
const GAL={
tba:{rows:[[1],[2,3,6],[5,7],[4],[8,9],[11,12,10],[13],[14]],alt:['Deux finalistes se tapent le poing devant le public','Un grimpeur suspendu, son coéquipier l\'encourage','Un grimpeur en action sous le regard de son partenaire','Deux finalistes saluent le public','Un grimpeur sur une prise rouge, son coéquipier au premier plan','Un grimpeur agrippé à un volume triangulaire','Un coéquipier regarde l\'essai de son partenaire','Silhouette d\'une athlète, sa coéquipière en arrière-plan','Deux grimpeuses se concentrent','Deux athlètes quittent la scène dans une lumière rouge','Une athlète observe le mur dans la lumière rouge','Deux athlètes courent vers la scène en souriant','Une athlète regarde derrière elle pendant l\'essai de sa partenaire','Deux grimpeuses se portent en riant'],
en:["Two finalists bump fists in front of the crowd", "A climber hangs on the wall as his teammate cheers him on", "A climber in action, watched by his partner", "Two finalists greet the crowd", "A climber on a red hold, his teammate in the foreground", "A climber gripping a triangular volume", "A teammate watches his partner's attempt", "Silhouette of an athlete, her teammate in the background", "Two climbers focus before their attempt", "Two athletes leave the stage in red light", "An athlete studies the wall in red light", "Two athletes run to the stage, smiling", "An athlete looks back during her partner's attempt", "Two climbers laugh as one carries the other"]},
tab:{rows:[[1],[3,2,7],[6,4],[8,5,9,10]],alt:['Grimpeur suspendu devant les montagnes au crépuscule','Portrait d\'un grimpeur dans le dévers, en noir et blanc','Grimpeur à l\'horizontale au-dessus du public','Grimpeuse concentrée sur un mur blanc','Grimpeuse en mouvement, flou de vitesse','Les finalistes en lecture de bloc','Grimpeur en maillot jaune suspendu d\'une main','Grimpeur en suspension, en noir et blanc','Grimpeuse sur une prise bleue','Une athlète enfile ses chaussons'],
en:["Climber hanging in front of the mountains at dusk", "Portrait of a climber on the overhang, in black and white", "Climber stretched out horizontally above the crowd", "Climber focused on a white wall", "Climber on the move, motion blur", "The finalists read the boulder", "Climber in a yellow shirt hanging by one hand", "Climber in mid-air, in black and white", "Climber on a blue hold", "An athlete puts on her climbing shoes"]},
ag:{rows:[[5],[3,2,1],[7,6,4,8]],alt:['Antoine Girard, tee-shirt couvert de magnésie','Portrait d\'Antoine Girard contre le mur','Antoine Girard sur un volume devant une verrière','Mouvement dans le dévers, pose longue','Silhouette en dévers sous la verrière de la salle','Gros plan sur les mains','Antoine Girard tête en bas dans un bloc','Entraînement sur poutre'],
en:["Antoine Girard, his T-shirt covered in chalk", "Portrait of Antoine Girard against the wall", "Antoine Girard on a volume in front of a large window", "Movement on the overhang, long exposure", "Silhouette on the overhang beneath the gym's glass roof", "Close-up of the hands", "Antoine Girard upside down on a boulder", "Hangboard training"]}};
// Compétitions : pour en ajouter une, copier un bloc ci-dessous et ajouter ses photos dans GAL.
// Le menu, la page Compétitions et la page de l'événement se créent tout seuls.
const COMPS=[
{id:'tba-5',gal:'tba',name:'TBA 5',kind:['Finale pro','Pro final'],place:['Climbing District, Paris','Climbing District, Paris'],date:['14 novembre 2026','November 14, 2026'],card:'Paris, 2026',cover:'tba-4',pos:'58% 50%',
text:["Le TBA est une compétition majeure en trois étapes. Celle de Paris réunit certains des meilleurs grimpeurs du monde. Le samedi 14 novembre 2026, elle se déroulait à Climbing District, et j'ai eu la chance de la couvrir.","The TBA is a major competition made up of three stops, with the Paris leg bringing together some of the best climbers in the world. On Saturday, November 14, 2026, it took place at Climbing District, and I had the opportunity to cover it."]},
{id:'tab',gal:'tab',name:'Tout à Blocs',kind:['Finale internationale','International final'],place:["L'Argentière-la-Bessée","L'Argentière-la-Bessée"],date:['juillet 2026','July 2026'],card:"L'Argentière-la-Bessée, 2026",cover:'tab-3',pos:'50% 50%',
text:["Le Tout à Blocs (TAB) est un rendez-vous incontournable du circuit de bloc. Chaque été, il réunit à L'Argentière-la-Bessée des grimpeurs de tous niveaux et certains des meilleurs athlètes internationaux. J'ai eu la chance de couvrir l'édition 2026 au plus près de l'action.","Tout à Blocs (TAB) is a flagship event on the bouldering circuit. Every summer in L'Argentière-la-Bessée, France, it brings together climbers of all levels and some of the world's top athletes. I had the opportunity to cover the 2026 edition up close."]}
];
const bi=(f,e)=>`<span lang="fr">${f}</span><span lang="en">${e}</span>`;
$('#comp-menu').innerHTML=COMPS.map(c=>`<a href="#${c.id}">${c.name}</a>`).join('');
$('#comps').innerHTML=COMPS.map(c=>`<a class="tile" href="#${c.id}"><img src="photos/${c.cover}.webp" alt="" style="object-position:${c.pos}"><div><h2>${c.name}</h2><p>${bi(...c.kind)}<br>${c.card}</p><b>${bi('Voir les photos','View the photos')}</b></div></a>`).join('');
$('#comp-pages').innerHTML=COMPS.map((c,i)=>{const n=COMPS[(i+1)%COMPS.length];return`<section class="page" id="p-${c.id}" hidden><div class="wrap"><div class="head"><a class="back" href="#competitions">${bi('Toutes les compétitions','All competitions')}</a><h1>${c.name}</h1><p class="dim">${bi(c.kind[0]+', '+c.place[0]+', '+c.date[0],c.kind[1]+', '+c.place[1]+', '+c.date[1])}</p></div><div class="gal" data-gal="${c.gal}"></div>
<div class="story"><h2>${bi("L'événement",'The event')}</h2><div><p>${bi(...c.text)}</p><button class="btn" type="button" data-contact="event">${bi('Faire couvrir mon événement','Have my event covered')}</button></div></div>
${n===c?'':`<a class="next" href="#${n.id}"><span><img loading="lazy" src="photos/${n.cover}.webp" alt=""></span><div><p class="dim">${bi('À voir aussi','You may also like')}</p><h3>${n.name}</h3></div></a>`}</div></section>`}).join('');
for(const box of $$('[data-gal]')){const k=box.dataset.gal,g=GAL[k],order=g.rows.flat();
box.innerHTML=g.rows.map(r=>{const sum=r.reduce((a,n)=>a+DIM[k+'-'+n][0]/DIM[k+'-'+n][1],0);return`<div class="row rise">${r.map(n=>{const[w,h]=DIM[k+'-'+n],id=k+'-'+n;return`<button type="button" class="${w>h?'wide':''}" data-n="${n}" style="flex:${(w/h).toFixed(3)} 1 0;aspect-ratio:${w}/${h}"><img loading="lazy" decoding="async" ${MINI.has(id)?`srcset="galerie/${id}-m.webp ${w>h?1000:800}w, galerie/${id}.webp ${w}w" sizes="(max-width:640px) ${w>h?100:50}vw, calc(min(1240px, 92vw) * ${(w/h/sum).toFixed(3)})" `:''}src="galerie/${k}-${n}.webp" width="${w}" height="${h}" alt="${g.alt[n-1]}" data-en="${g.en[n-1]}"></button>`}).join('')}</div>`}).join('');
const tall=[...box.querySelectorAll('button:not(.wide)')];if(tall.length%2){const x=tall[tall.length-1];x.classList.add('solo');const m=x.querySelector('img');if(m.sizes)m.sizes=m.sizes.replace('50vw','100vw')}
box.addEventListener('click',e=>{const a=e.target.closest('button');if(!a||!window.PhotoSwipe)return;
const p=new PhotoSwipe({index:order.indexOf(+a.dataset.n),dataSource:order.map(n=>{const[w,h]=DIM[k+'-'+n];return{src:`galerie/${k}-${n}.webp`,width:w,height:h,alt:g.alt[n-1],en:g.en[n-1]}}),bgOpacity:1,showHideAnimationType:still?'none':'fade',padding:{top:52,bottom:56,left:8,right:8}});
p.on('uiRegister',()=>p.ui.registerElement({name:'cap',className:'pswp__cap',appendTo:'root',onInit:el=>p.on('change',()=>{el.textContent=p.currSlide.data[root.dataset.lang==='fr'?'alt':'en']})}));p.init()})}

// Protection : pas de clic droit, d'appui long ni de glisser-déposer sur les photos
for(const t of ['contextmenu','dragstart'])document.addEventListener(t,e=>{if(e.target.closest('img,.tile,.next,.row,.hero,.pswp'))e.preventDefault()});

// Diaporama d'accueil
const HERO=[['tab-1','tab','28% 50%'],['tba-14','tba-5','60% 50%'],['ag-5','pictures','55% 50%'],['tba-5','tba-5','45% 50%'],['tab-6','tab','60% 60%']];
const hero=$('#hero'),imgs=[hero.querySelector('img')];let cur=0,play=!still;
for(const[f,,pos]of HERO.slice(1)){const i=new Image;i.alt='';i.style.objectPosition=pos;i.dataset.src=`photos/${f}.webp`;hero.prepend(i);imgs.push(i)}
const fetchHero=i=>{const m=imgs[i%imgs.length];if(m.dataset.src){m.src=m.dataset.src;delete m.dataset.src}};
addEventListener('load',()=>setTimeout(()=>fetchHero(1),600));
$('#dots').innerHTML=HERO.map((_,i)=>`<button type="button" data-i="${i}" aria-label="Photo ${i+1}"></button>`).join('')+'<button type="button" id="pause"></button>';
const show=i=>{fetchHero(i);if(document.readyState==='complete')fetchHero(i+1);cur=i;imgs.forEach((m,j)=>m.classList.toggle('on',j===i));$$('#dots [data-i]').forEach((d,j)=>j===i?d.setAttribute('aria-current','true'):d.removeAttribute('aria-current'));$('#hlink').href='#'+HERO[i][1]};
const pb=()=>{$('#pause').textContent=play?'❚❚':'▶';$('#pause').setAttribute('aria-label',play?'Pause':'Lecture / Play')};
$('#dots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='pause')play=!play;else{show(+b.dataset.i);play=false}pb()});
show(0);pb();setInterval(()=>{const n=(cur+1)%HERO.length;if(play&&!document.hidden&&!$('#p-home').hidden&&!sheet.open){if(imgs[n].complete&&imgs[n].naturalWidth)show(n);else fetchHero(n)}},6000);

// Pages
const NAMES={home:['Accueil','Home'],competitions:['Compétitions','Competitions'],editorial:['Séries éditoriales','Editorial series'],pictures:['Antoine Girard','Antoine Girard'],excerpt:['Extrait du texte','Text excerpt'],work:['Travailler ensemble','Work with me'],about:['À propos','About'],'mentions-legales':['Mentions légales','Legal notice']};
const PARENT={pictures:'editorial',excerpt:'editorial'};
for(const c of COMPS){NAMES[c.id]=[c.name,c.name];PARENT[c.id]='competitions'}
let page='home';const menu=o=>{$('#top').classList.toggle('open',o);$('#burger').setAttribute('aria-expanded',o)};
const title=()=>{const l=root.dataset.lang==='fr'?0:1;document.title=page==='home'?'Gabin Balland--Kirchhoffer, '+['photographe sportif et escalade','sports and climbing photographer'][l]:NAMES[page][l]+' | Gabin Balland--Kirchhoffer'};
const go=first=>{const h=location.hash.slice(1),to=Object.prototype.hasOwnProperty.call(NAMES,h)?h:'home';menu(false);if(sheet.open)sheet.close();
const swap=()=>{page=to;for(const s of $$('.page'))s.hidden=s.id!=='p-'+to;for(const a of $$('#nav a')){const t=a.hash.slice(1);t===to||t===PARENT[to]?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')}title();scrollTo({top:0,behavior:'instant'})};
if(first||to===page)return swap();if(document.startViewTransition&&!still)document.startViewTransition(swap);else swap();$('#main').focus({preventScroll:true})};
$('#burger').onclick=()=>menu(!$('#top').classList.contains('open'));addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});

// Contact
const sheet=$('#sheet'),TYPES={club:['Suivi de club en compétition','Club competition coverage'],event:['Événement ou marque','Event or brand'],editorial:['Série éditoriale','Editorial series'],other:['Autre demande','Something else']};
const L=()=>root.dataset.lang==='fr'?0:1,val=i=>$('#'+i).value.trim();
const text=()=>{const l=L(),t=TYPES[$('#f-type').value][l],n=val('f-name'),w=val('f-when'),m=val('f-msg');return[l?'Hi Gabin,':'Bonjour Gabin,',(l?'Project: ':'Projet : ')+t,w&&(l?'Date and place: ':'Date et lieu : ')+w,m,n].filter(Boolean).join('\n\n')};
const links=()=>{const t=encodeURIComponent(text());$('#viaW').href='https://wa.me/33612446054?text='+t;$('#viaM').href=`mailto:contact.gabinphotos@gmail.com?subject=${encodeURIComponent(TYPES[$('#f-type').value][L()])}&body=${t}`};
const types=()=>{const v=$('#f-type').value||'club';$('#f-type').innerHTML=Object.entries(TYPES).map(([k,t])=>`<option value="${k}">${t[L()]}</option>`).join('');$('#f-type').value=v};
document.addEventListener('click',e=>{const b=e.target.closest('[data-contact]');if(!b)return;menu(false);if(b.dataset.contact)$('#f-type').value=b.dataset.contact;links();$('#say').textContent='';if(sheet.showModal)sheet.showModal();else sheet.setAttribute('open','')});
const shut=()=>sheet.close?sheet.close():sheet.removeAttribute('open');$('#shx').onclick=shut;sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
$('#form').addEventListener('input',links);$('#form').addEventListener('submit',e=>e.preventDefault());
$('#copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(text())}catch{ok=false}$('#say').textContent=ok?(L()?'Copied. Paste it into Instagram or your email.':'Message copié. Collez-le dans Instagram ou votre e-mail.'):(L()?'Copy was blocked by the browser.':'Copie bloquée par le navigateur.')};

// Langue
const lang=l=>{root.dataset.lang=root.lang=l;$$('[data-set]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.set===l));types();links();title();for(const i of $$('img[data-en]')){i.dataset.fr??=i.alt;i.alt=l==='fr'?i.dataset.fr:i.dataset.en}try{localStorage.setItem('lang',l)}catch{}};
$$('[data-set]').forEach(b=>b.onclick=()=>lang(b.dataset.set));let saved;try{saved=localStorage.getItem('lang')}catch{}
lang(saved==='en'||saved==='fr'?saved:/^fr/i.test(navigator.language||'fr')?'fr':'en');addEventListener('hashchange',()=>go());go(true);
// Le bouton flottant s'efface quand le pied de page est visible
const io=new IntersectionObserver(([x])=>$('.float').style.visibility=x.isIntersecting?'hidden':'');io.observe($('#foot'));
}
