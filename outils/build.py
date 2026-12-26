# Construit le vrai site (une page par rubrique et par langue) a partir de la maquette site/index.html
import re,os,shutil,json,time,copy,glob,unicodedata,sys
from bs4 import BeautifulSoup,NavigableString,Comment
from playwright.sync_api import sync_playwright
from PIL import Image
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));S=B+'/site';D=B+'/dist-'+time.strftime('%H%M%S')+'/gabinphotos-site';O='https://www.gabinphotos.fr'
N='Gabin Balland--Kirchhoffer'
def slug(t):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',t.lower().replace("l'",'').replace("d'",'').replace('œ','oe')).encode('ascii','ignore').decode()).strip('-')
# ---------- adresses [francais, anglais] ----------
R={'home':['/','/en/'],'competitions':['/competitions/','/en/competitions/'],'editorial':['/series-editoriales/','/en/editorial-series/'],
'pictures':['/series-editoriales/antoine-girard/','/en/editorial-series/antoine-girard/'],'excerpt':['/series-editoriales/antoine-girard/extrait/','/en/editorial-series/antoine-girard/excerpt/'],
'work':['/travailler-ensemble/','/en/work-with-me/'],'about':['/a-propos/','/en/about/'],'mentions-legales':['/mentions-legales/','/en/legal-notice/']}
SLUG={'tba-5':'tba-5-paris','tab':'tout-a-blocs-2026'}
PARENT={'pictures':'editorial','excerpt':'editorial'}
# ---------- anciennes adresses du site Google ----------
OLD={'home':'home','competition-photos':'competitions','competition-photos/tba-5':'tba-5','competition-photos/tab':'tab','editorial-series':'editorial','editorial-series/pictures':'pictures','editorial-series/editorial-text-excerpt':'excerpt','work-with-me':'work','about':'about'}
# ---------- titres et descriptions pour Google ----------
M={'home':[["Photographe sportif et escalade à Lyon | "+N,"Photographe sportif basé à Lyon, spécialisé en escalade : compétitions de bloc, séries éditoriales et documentaire, pour les clubs, événements et marques."],
 ["Climbing and sports photographer in Lyon, France | "+N,"Sports photographer based in Lyon, France, specializing in climbing: bouldering competitions, editorial series and documentary work for clubs, events and brands."]],
'competitions':[["Photos de compétitions d'escalade | "+N,"Galeries photo de compétitions d'escalade de bloc : TBA 5 à Paris et Tout à Blocs à L'Argentière-la-Bessée, au plus près des athlètes."],
 ["Climbing competition photos | "+N,"Photo galleries from bouldering competitions in France: TBA 5 in Paris and Tout à Blocs in L'Argentière-la-Bessée, up close with the athletes."]],
'tba-5':[["Team Boulder Arena 2026 à Paris, photos du TBA 5 | "+N,"Les photos de la finale pro du TBA 5 (Team Boulder Arena), compétition d'escalade de bloc, le 14 novembre 2026 à Climbing District, Paris."],
 ["Team Boulder Arena 2026 in Paris, TBA 5 photos | "+N,"Photos from the pro final of TBA 5 (Team Boulder Arena), a bouldering competition held on November 14, 2026 at Climbing District, Paris."]],
'tab':[["Photos du Tout à Blocs 2026, finale d'escalade | "+N,"Les photos de la finale internationale du Tout à Blocs 2026, compétition d'escalade de bloc à L'Argentière-la-Bessée. Par "+N+"."],
 ["Tout à Blocs 2026 photos, climbing final | "+N,"Photos from the international final of Tout à Blocs 2026, a bouldering event in L'Argentière-la-Bessée, France. By "+N+"."]],
'editorial':[["Dans le quotidien d'un grimpeur, série éditoriale | "+N,"Série éditoriale en photos et en textes sur le quotidien de grimpeurs de haut niveau : Jocelyn Thierriot et Antoine Girard."],
 ["A Day in the Life of a Climber, editorial series | "+N,"An editorial series in photos and words on the daily lives of high-level climbers: Jocelyn Thierriot and Antoine Girard."]],
'pictures':[["Antoine Girard, grimpeur : portraits et photos | "+N,"Portraits et photos d'entraînement du grimpeur Antoine Girard, épisode 2 de la série « Dans le quotidien d'un grimpeur »."],
 ["Antoine Girard, climber: portraits and photos | "+N,"Portraits and training photos of climber Antoine Girard, from episode 2 of the series “A Day in the Life of a Climber”."]],
'excerpt':[["Antoine Girard : le mot du grimpeur | "+N,"Après 18 ans de grimpe, Antoine Girard raconte ce qui le fait vibrer, ses échecs et son envie de progresser. Extrait de l'épisode 2."],
 ["Antoine Girard: the climber's words | "+N,"After 18 years of climbing, Antoine Girard talks about what drives him, his failures and his will to improve. Excerpt from episode 2."]],
'work':[["Photographe de compétition d'escalade à Lyon et en France","Suivi de club en Coupe de France, championnat ou open, couverture d'événements et séries éditoriales. Photos triées et retouchées, livrées sous 48 h."],
 ["Climbing competition photographer in Lyon and across France","Club coverage at French Cups, championships and opens, event coverage and editorial series. Curated, retouched photos delivered within 48 hours."]],
'about':[["À propos de "+N+", photographe à Lyon","Photographe sportif à Lyon, spécialisé en escalade : Coupe de France, Tout à Blocs, TBA 5 Paris, open international, contests et séries documentaires."],
 ["About "+N+", photographer in Lyon","Sports photographer in Lyon, specializing in climbing: French Cup, Tout à Blocs, TBA 5 Paris, International Open, local comps and documentary series."]],
'mentions-legales':[["Mentions légales | "+N,"Éditeur, hébergement, droits sur les photographies et droit à l'image du site de "+N+", photographe sportif."],
 ["Legal notice | "+N,"Publisher, hosting, photo copyright and image rights for the website of "+N+", sports photographer."]]}
SHARE={'tab':'tab','tba-5':'tba','pictures':'ag','excerpt':'ag','editorial':'ag'}
SUFFIX={'tab':[', Tout à Blocs 2026']*2,'tba':[', TBA 5 Paris 2026']*2,'ag':[', Antoine Girard']*2}
PFX={'tab':'tout-a-blocs-2026','tba':'tba-5-paris-2026','ag':'antoine-girard-escalade','w':'photographe-escalade','portrait':'gabin-balland-kirchhoffer-photographe'}
CSP="default-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self' https://gbk-audience.gabinphotos.workers.dev; base-uri 'none'; form-action 'none'"
# ---------- rendu de la maquette ----------
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--allow-file-access-from-files']);pg=b.new_page(locale='fr-FR');pg.goto('file://'+S+'/index.html');pg.wait_for_timeout(600)
    html=pg.content();TYPES=pg.evaluate("()=>{const g=()=>[...document.querySelectorAll('#f-type option')].map(o=>[o.value,o.textContent]);const f=g();document.querySelector('[data-set=en]').click();return[f,g()]}");b.close()
src=re.search(r'const HERO=(\[\[.*?\]\]);',open(S+'/index.html').read())[1];HERO=json.loads(src.replace("'",'"'))
base=BeautifulSoup(html,'lxml')
comps=[x['id'][2:] for x in base.select('#comp-pages > section')]
for c in comps:
    k=SLUG.get(c) or slug(base.select_one(f'#p-{c} h1').get_text());R[c]=['/competitions/'+k+'/','/en/competitions/'+k+'/'];PARENT[c]='competitions'
    if c not in M:
        h=base.select_one(f'#p-{c} h1').get_text();d=[base.select_one(f'#p-{c} .head .dim [lang={l}]').get_text() for l in('fr','en')]
        M[c]=[["Photos "+h+", escalade | "+N,f"Photos d'escalade : {h}. {d[0]}. Par {N}."],[h+" photos, climbing | "+N,f"Climbing photos: {h}. {d[1]}. By {N}."]]
# ---------- fichiers ----------
os.makedirs(D);
for d in('fonts','vendor'):shutil.copytree(f'{S}/{d}',f'{D}/{d}')
for f in glob.glob(S+'/partage*.jpg')+glob.glob(S+'/*.png')+[S+'/favicon.ico']:shutil.copy(f,D)
FILE={}
for k in('photos','galerie'):os.makedirs(f'{D}/{k}')
alts={os.path.basename(i['src'])[:-5]:i['data-fr'] if i.get('data-fr') else i['alt'] for i in base.select('.gal img')}
for f in sorted(glob.glob(S+'/photos/*.webp')+glob.glob(S+'/galerie/*.webp')):
    k=os.path.basename(os.path.dirname(f));n=os.path.basename(f)[:-5];m=re.fullmatch(r'([a-z]+)(?:-(\d+))?(-m)?',n);g=PFX.get(m[1],slug(m[1]));t=g+(f'-{m[2]}' if m[2] else '')
    if k=='galerie':
        a=slug(alts[m[1]+'-'+m[2]]);a='-'.join([w for w in a.split('-') if w not in('de','du','des','un','une','le','la','les','dans','au','aux','a','en','et','sur','sa','son','ses','pendant','dun','antoine','girard')][:6]);t=f'{g}-{a}-{m[2]}'+(m[3] or '')
    new=f'/{k}/{t}.webp';FILE[f'{k}/{n}.webp']=new;assert not os.path.exists(D+new),new;shutil.copy(f,D+new)
SIZE={v:Image.open(D+v).size for v in FILE.values()}
def url(u):
    q=re.sub(r'^\./','',u)
    return FILE[q]
css=''.join(x.get_text() for x in base.find_all('style')).replace('\n','').replace('url(fonts/','url(/fonts/')
def rep(a,b):
    global css;assert a in css,a;css=css.replace(a,b)
rep('html[data-lang=fr] body [lang=en],html[data-lang=en] body [lang=fr],[hidden]','[hidden]')
rep('.lang button{background:none;border:0;','.lang a{display:grid;place-items:center;text-decoration:none;');rep('.lang [aria-pressed=true]','.lang [aria-current]');rep('.top .lang button{','.top .lang a{')
css='@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}'+css
person={'@type':'Person','@id':O+'/#gabin','name':N,'givenName':'Gabin','familyName':'Balland--Kirchhoffer','url':O+'/','image':O+FILE['photos/portrait.webp'],'email':'mailto:contact.gabinphotos@gmail.com','address':{'@type':'PostalAddress','addressLocality':'Lyon','addressCountry':'FR'},'workLocation':{'@type':'City','name':'Lyon'},'sameAs':['https://www.instagram.com/gabin_photos','https://www.linkedin.com/in/gabin-balland-kirchhoffer-041149432']}
def who(L):return{**person,'jobTitle':['Photographe sportif','Sports photographer'][L],'knowsAbout':[['Photographie sportive',"Photographie d'escalade","Escalade de bloc","Compétitions d'escalade"],['Sports photography','Climbing photography','Bouldering','Climbing competitions']][L]}
esc=lambda t:t.replace('&','&amp;').replace('"','&quot;').replace('<','&lt;')
def label(k,L):return{'home':['Accueil','Home'],'competitions':['Compétitions','Competitions'],'editorial':['Séries éditoriales','Editorial series'],'pictures':['Antoine Girard']*2,'excerpt':['Le mot du grimpeur',"The climber's words"],'work':['Travailler ensemble','Work with me'],'about':['À propos','About'],'mentions-legales':['Mentions légales','Legal notice']}.get(k) and {'home':['Accueil','Home'],'competitions':['Compétitions','Competitions'],'editorial':['Séries éditoriales','Editorial series'],'pictures':['Antoine Girard']*2,'excerpt':['Le mot du grimpeur',"The climber's words"],'work':['Travailler ensemble','Work with me'],'about':['À propos','About'],'mentions-legales':['Mentions légales','Legal notice']}[k][L] or base.select_one(f'#p-{k} h1').get_text()
IMGS={}
def page(k,L,extra=None):
    l=['fr','en'][L];s=copy.deepcopy(base);body=s.body
    for x in body.find_all(['script','style']):x.decompose()
    for x in body.find_all(string=lambda t:isinstance(t,Comment)):x.extract()
    # une seule page, une seule langue
    for sec in body.select('section.page'):
        if sec['id']!='p-'+k:sec.decompose()
    cp=body.select_one('#comp-pages')
    if cp:cp.unwrap()
    if extra:body.select_one('main').append(BeautifulSoup(extra,'html.parser'))
    else:
        sec=body.select_one('section.page');sec.attrs.pop('hidden',None)
    for i in body.select('img'):
        fr=i.get('data-fr') or i.get('alt','')
        i['alt']=i['data-en'] if L and i.get('data-en') else fr
    for x in body.find_all(attrs={'lang':True}):
        if x.attrs is None or x.decomposed:continue
        if x['lang']!=l:x.decompose()
        elif x.name=='span' and len(x.attrs)==1:x.unwrap()
        else:del x['lang']
    # langue
    g=body.select_one('.lang');g['aria-label']=['Langue','Language'][L];g.clear()
    for j,c in enumerate(('fr','en')):
        a=s.new_tag('a',href=R[k][j] if k in R else R['home'][j],hreflang=c,lang=c,rel='alternate');a['aria-label']=['FR, français','EN, English'][j];a.string=c.upper()
        if j==L:a['aria-current']='true'
        g.append(a)
    # diaporama
    h=body.select_one('#hero')
    if h:
        for i in h.find_all('img'):
            if 'on' not in i.get('class',[]):i.decompose()
        i=h.img;i['src']='photos/'+HERO[0][0]+'.webp';h.select_one('#dots').clear()
        h['data-slides']=json.dumps([[FILE[f'photos/{f}.webp'],R[t][L],q] for f,t,q in HERO],separators=(',',':'));h.select_one('#hlink')['href']='#'+HERO[0][1]
    # liens internes
    for a in body.select('a[href^="#"]'):
        t=a['href'][1:];a['href']=R[t][L];a.attrs.pop('aria-current',None)
        if a.find_parent(id='nav') and t in(k,PARENT.get(k)):a['aria-current']='page' if t==k else 'true'
    # photos
    for n,i in enumerate(body.select('main img')):
        q=i['src'];gal=i.find_parent(class_='gal')
        if gal:
            t=os.path.basename(q)[:-5].rsplit('-',1)[0];i['data-cap']=i['alt'];x=SUFFIX.get(t,['',''])[L]
            if x.strip(', ') not in i['alt']:i['alt']+=x
        i['src']=url(q)
        if i.get('srcset'):i['srcset']=', '.join(FILE[c.strip().split()[0]]+' '+c.strip().split()[1] for c in i['srcset'].split(','))
        w,H=SIZE[i['src']]
        i['width'],i['height']=w,H
        for z in('data-fr','data-en'):i.attrs.pop(z,None)
        i.attrs.pop('fetchpriority',None)
        if n==0:i.attrs.pop('loading',None);i.attrs.pop('decoding',None);i['fetchpriority']='high'
        if not i.get('style'):i.attrs.pop('style',None)
    sel=body.select_one('#f-type');sel.clear()
    for v,t in TYPES[L]:
        o=s.new_tag('option',value=v);o.string=t;sel.append(o)
    body.select_one('#shx')['aria-label']=['Fermer','Close'][L]
    for x in body.select('[aria-pressed]'):x.attrs.pop('aria-pressed')
    say=body.select_one('#say');say.clear()
    # donnees pour Google
    ld=[];T,desc=(M[k][L] if k in M else ('',''));U=O+R[k][L] if k in R else O
    if k=='home':ld+=[{'@type':'WebSite','@id':O+'/#site','name':N,'alternateName':['Gabin Photos','gabinphotos.fr'],'url':O+'/','inLanguage':['fr','en'],'publisher':{'@id':O+'/#gabin'}},who(L)]
    if k=='about':ld.append({'@type':'ProfilePage','url':U,'inLanguage':l,'mainEntity':who(L)})
    if k in R and k!='home':
        c=[k]
        while c[0] in PARENT:c.insert(0,PARENT[c[0]])
        c.insert(0,'home');ld.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':n+1,'name':label(x,L),'item':O+R[x][L]} for n,x in enumerate(c)]})
    G=[i for i in body.select('.gal img')]
    if G:
        IMGS[k]=[i['src'] for i in G]
        ld.append({'@type':'ImageGallery','name':T.split(' | ')[0],'description':desc,'url':U,'inLanguage':l,'creator':{'@id':O+'/#gabin'},'image':[{'@type':'ImageObject','contentUrl':O+i['src'],'name':i['data-cap'],'caption':i['alt'],'width':int(i['width']),'height':int(i['height']),'creator':{'@type':'Person','name':N,'url':O+'/'},'creditText':N,'copyrightNotice':'© '+N,'license':O+R['mentions-legales'][L],'acquireLicensePage':O+R['work'][L]} for i in G]})
    share='/partage-'+SHARE[k]+'.jpg' if k in SHARE else '/partage.jpg'
    H=[f'<meta http-equiv="Content-Security-Policy" content="{CSP}">','<meta name="viewport" content="width=device-width,initial-scale=1">',f'<title>{esc(T or extra and ["Page introuvable","Page not found"][L])}</title>']
    if k in R:
        H+=[f'<meta name="description" content="{esc(desc)}">','<meta name="robots" content="index, follow, max-image-preview:large, noai, noimageai">',f'<link rel="canonical" href="{U}">',
        *[f'<link rel="alternate" hreflang="{c}" href="{O+R[k][j]}">' for c,j in(('fr',0),('en',1),('x-default',1))],
        f'<meta property="og:type" content="website"><meta property="og:site_name" content="{N}"><meta property="og:locale" content="{["fr_FR","en_US"][L]}"><meta property="og:locale:alternate" content="{["en_US","fr_FR"][L]}"><meta property="og:title" content="{esc(T)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{U}"><meta property="og:image" content="{O+share}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">']
    else:H.append('<meta name="robots" content="noindex">')
    H+=[f'<meta name="author" content="{N}"><meta name="copyright" content="© {N}, {["tous droits réservés","all rights reserved"][L]}"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="theme-color" content="#0b0a0a">',
    '<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">','<link rel="preload" as="font" type="font/woff2" href="/fonts/oswald-latin-500-normal.woff2" crossorigin>']
    if G:H.append('<script defer src="/vendor/photoswipe.umd.min.js"></script>')
    H.append('<script defer src="/site.js"></script><script defer src="/stats.js"></script>')
    if ld:H.append('<script type="application/ld+json">'+json.dumps({'@context':'https://schema.org','@graph':ld},ensure_ascii=False,separators=(',',':')).replace('</','<\\/')+'</script>')
    H.append('<style>'+css+'</style>')
    inner=body.decode_contents(formatter='minimal').strip();inner=re.sub(r'\n\s*\n+','\n',inner).replace('</wbr>','')
    if G:inner+='\n<link rel="stylesheet" href="/vendor/photoswipe.css">'
    out='<!DOCTYPE html>\n<html lang="'+l+'"><head><meta charset="utf-8">\n'+'\n'.join(H)+f'\n</head><body data-page="{k}">\n'+inner+'\n</body></html>\n'
    assert 'claude' not in out.lower()
    return out
def write(path,t):
    f=D+path+('index.html' if path.endswith('/') else '');os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'w').write(t)
for k in R:
    for L in(0,1):write(R[k][L],page(k,L))
E404='<section class="page"><div class="wrap"><div class="head" style="min-height:52vh"><h1>Page introuvable</h1><p class="dim">Cette page n\'existe pas ou a changé d\'adresse. This page does not exist or has moved.</p><p style="margin-top:28px;display:flex;flex-wrap:wrap;gap:12px"><a class="btn r" href="/">Accueil</a><a class="btn" href="/competitions/">Compétitions</a><a class="btn" href="/en/">English</a></p></div></div></section>'
write('/404.html',page('introuvable',0,E404))
for o,k in OLD.items():
    if '/'+o+'/' in[x for v in R.values() for x in v]:continue
    u=R[k][0];write('/'+o+'/',f'<!DOCTYPE html>\n<html lang="fr"><head><meta charset="utf-8"><title>{esc(M[k][0][0])}</title><meta http-equiv="refresh" content="0;url={O+u}"><link rel="canonical" href="{O+u}"></head><body><a href="{u}">{esc(M[k][0][0])}</a></body></html>\n')
shutil.copy(B+'/outils/stats.js',D+'/stats.js')
js=open(B+'/outils/site.js').read();a='/*ROUTES*/{}';assert a in js;open(D+'/site.js','w').write(js.replace(a,json.dumps(R,separators=(',',':'))))
x=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
for k in R:
    for L in(0,1):
        x.append(f'<url><loc>{O+R[k][L]}</loc>'+''.join(f'<xhtml:link rel="alternate" hreflang="{c}" href="{O+R[k][j]}"/>' for c,j in(('fr',0),('en',1),('x-default',1)))+''.join(f'<image:image><image:loc>{O+i}</image:loc></image:image>' for i in IMGS.get(k,[]))+'</url>')
open(D+'/sitemap.xml','w').write('\n'.join(x+['</urlset>'])+'\n')
rb=open(S+'/robots.txt').read().strip()
open(D+'/robots.txt','w').write(rb+f'''

# Google Images : seules les photos signees (dossier galerie) et le portrait sont proposes.
User-agent: Googlebot-Image
Allow: {FILE['photos/portrait.webp']}
Disallow: /photos/

Sitemap: {O}/sitemap.xml
''')
open(D+'/.nojekyll','w').close();open(D+'/CNAME','w').write('www.gabinphotos.fr\n')
open(B+'/dist.path','w').write(D);json.dump(R,open(B+'/routes.json','w'))
print(sum(len(f) for _,_,f in os.walk(D)),'fichiers',D)
for k in R:print(k,[ (len(M[k][L][0]),len(M[k][L][1])) for L in(0,1)],R[k])
