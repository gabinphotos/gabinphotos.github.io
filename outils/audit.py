from playwright.sync_api import sync_playwright
import subprocess,time,json,os,sys,re,glob
from PIL import Image,ImageChops
D=open('/home/claude/dist.path').read();R=json.load(open('/home/claude/routes.json'));OLDD=sys.argv[1]
class S:
    def __init__(s,d,p):s.p=subprocess.Popen(['python3','-m','http.server',str(p),'-d',d],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
A=S(D,8140);Z=S(OLDD,8141);time.sleep(1);U='http://localhost:8140';W='http://localhost:8141/'
V={'iPhone SE':(320,568,2),'iPhone 15':(393,852,3),'Android':(412,915,2.6),'paysage':(852,393,3),'iPad':(820,1180,2),'iPad pays.':(1180,820,2),'portable':(1440,900,1),'grand ecran':(2560,1440,1)}
JS="""()=>{const v=e=>{const r=e.getBoundingClientRect();return e.offsetParent&&r.width&&r.height};const out=[...document.querySelectorAll('h1,h2,h3,p,a,button,li,input,select,textarea')].filter(e=>v(e)&&!e.closest('.nav')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.textContent.trim().slice(0,30));
const small=[...document.querySelectorAll('button,.btn,.nav a,.tile,.ways a,.lang a')].filter(e=>v(e)&&getComputedStyle(e).visibility=='visible'&&(e.getBoundingClientRect().height<40||e.getBoundingClientRect().width<34)).map(e=>(e.textContent.trim()||e.ariaLabel||'').slice(0,20));
return{ov:document.documentElement.scrollWidth-innerWidth,out,small,h1:[...document.querySelectorAll('h1')].filter(v).length}}"""
os.makedirs('/home/claude/cmp',exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);err=[]
    for n,(w,h,d) in V.items():
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=d,has_touch=w<1200,is_mobile=w<1200,locale='fr-FR');pg=c.new_page()
        pg.on('pageerror',lambda e:err.append(str(e)));pg.on('console',lambda m:m.type in('error','warning') and err.append(m.text));pg.on('response',lambda r:r.status>=400 and err.append(str(r.status)+' '+r.url))
        bad=[]
        for k,v in R.items():
            for u in v:
                pg.goto(U+u);o=pg.evaluate(JS)
                if o['ov']>0 or o['out'] or o['small'] or o['h1']!=1:bad.append((u,o))
        print(n,w,'x',h,'| defauts:',bad or 'aucun');c.close()
    print('erreurs:',set(err) or 'aucune')
    # comparaison visuelle avec la version en ligne
    HIDE="*{animation:none!important;transition:none!important}.hero>img{opacity:0!important}.hero>img.on{opacity:1!important}.rise{opacity:1!important}"
    for w,h in((1440,900),(393,852)):
        for L,l in enumerate(('fr','en')):
            c=b.new_context(viewport={'width':w,'height':h},locale=['fr-FR','en-US'][L],reduced_motion='reduce');a=c.new_page();z=c.new_page()
            for k,v in R.items():
                f=[]
                for q,u in((a,U+v[L]),(z,W+'#'+k)):
                    q.goto('about:blank');q.goto(u);q.add_style_tag(content=HIDE) if 0 else None
                    q.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')");q.wait_for_timeout(450);q.evaluate("Promise.all([...document.images].filter(i=>i.src&&i.offsetParent).map(i=>i.decode().catch(()=>0)))")
                    t=f'/home/claude/cmp/{k}-{l}-{w}-{len(f)}.png';q.screenshot(path=t,full_page=True);f.append(Image.open(t).convert('RGB'))
                if f[0].size!=f[1].size:print('TAILLE',k,l,w,f[0].size,f[1].size);continue
                x=ImageChops.difference(*f).convert('L').point(lambda i:255 if i>24 else 0);bb=x.getbbox();n=sum(x.histogram()[255:])
                if n>150:print('DIFF',k,l,w,n,bb)
            c.close()
    print('comparaison terminee')
    # parcours
    c=b.new_context(viewport={'width':393,'height':852},is_mobile=True,has_touch=True,locale='fr-FR');pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e));P=lambda:pg.url.replace(U,'')
    pg.goto(U+'/');pg.tap('#burger');pg.wait_for_timeout(350);pg.tap('#nav a[href="/travailler-ensemble/"]');pg.wait_for_url('**/travailler-ensemble/');print('menu mobile ->',P(),'|',pg.title())
    pg.locator('[data-contact=event]').tap();pg.wait_for_timeout(500);pg.fill('#f-name','Test & <b>');pg.fill('#f-msg','Été ?');print('contact:',pg.input_value('#f-type'),pg.get_attribute('#viaW','href')[:140]);pg.tap('#shx')
    pg.tap('.lang a[hreflang=en]');pg.wait_for_url('**/en/work-with-me/');print('langue ->',P(),pg.title(),'| lang',pg.evaluate('document.documentElement.lang'));pg.locator('[data-contact=club]').tap();print('contact en:',pg.get_attribute('#viaM','href')[:120]);pg.tap('#shx')
    pg.go_back();pg.wait_for_timeout(500);print('retour ->',P())
    g=R['tab'][0];pg.goto(U+g);pg.locator('.gal button').nth(1).tap();pg.wait_for_timeout(900);print('plein ecran:',pg.inner_text('.pswp__cap'),'|',pg.inner_text('.pswp__counter'));pg.keyboard.press('ArrowRight');pg.wait_for_timeout(600);print(' suivante:',pg.inner_text('.pswp__counter'),pg.inner_text('.pswp__cap'));pg.keyboard.press('Escape');pg.wait_for_timeout(500);print(' fermee:',pg.locator('.pswp').count()==0)
    pg.goto(U+'/');pg.wait_for_timeout(300);pg.locator('#dots [data-i="2"]').tap();print('diaporama lien 3:',pg.get_attribute('#hlink','href'))
    for x,y in(('/#tab',R['tab'][0]),('/#excerpt',R['excerpt'][0]),('/en/#about',R['about'][1]),('/#constructor','/#constructor')):
        pg.goto('about:blank');pg.goto(U+x);pg.wait_for_timeout(500);print('ancien lien',x,'->',P(),'OK' if P()==y else 'KO')
    # liens internes, balises, donnees
    urls=[x for v in R.values() for x in v];titles={};descs={}
    for u in urls:
        t=open(D+u+'index.html').read()
        for a in re.findall(r'(?:href|src)="(/[^"]*)"',t)+[q.strip().split()[0] for s in re.findall(r'srcset="([^"]*)"',t) for q in s.split(',')]:
            f=D+a.split('#')[0]
            if not(os.path.isfile(f) or os.path.isfile(f+'index.html')):print('LIEN CASSE',u,a)
        j=json.loads(re.search(r'ld\+json">(.*?)</script>',t,re.S)[1])
        titles.setdefault(re.search('<title>(.*?)</title>',t)[1],[]).append(u);descs.setdefault(re.search('name="description" content="(.*?)"',t)[1],[]).append(u)
        if re.search(r'data-(fr|en)=|href="#|hidden=""',t):print('RESTE',u,re.search(r'data-(fr|en)=|href="#|hidden=""',t)[0])
        if re.search('devis|tarif|quote|pricing',t,re.I):print('DEVIS',u)
    print('titres en double:',[v for v in titles.values() if len(v)>1] or 'aucun','| descriptions en double:',[v for v in descs.values() if len(v)>1] or 'aucune')
    pg2=b.new_page(java_script_enabled=False);pg2.goto(U+R['tba-5'][0]);print('sans JavaScript: photos',pg2.locator('.gal img').count(),'| liens menu',pg2.locator('#nav a').count());b.close()
import xml.dom.minidom as m;print('plan du site:',len(m.parse(D+'/sitemap.xml').getElementsByTagName('url')),'pages');A.p.terminate();Z.p.terminate()
