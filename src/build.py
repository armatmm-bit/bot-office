import json,glob,re,sys,os,shutil
D='/workspace/bot-office'; S=D+'/src'
build=int(open(D+'/version.txt').read().strip()) if os.path.exists(D+'/version.txt') else 0
if os.path.exists(D+'/index.html'):
    shutil.copy(D+'/index.html', f'{D}/backups/index.BUILD-{build}.html')
build+=1
PROFILE_TO_OFFICE={
 'Платформа Power Up':'Платформа Управления Power Up',
 'Кредит РК':'Сбор Новостей По Кредитам В Рк',
 'Ai Среда':'Ai Сообщесво По Средам',
 'JET':'Джет наблюдение',
 'ИИ видео':'ИИ видео мастерклас',
 'Бух Баланс Power Up':'Баланс Для Инвесторов Power Up',
 'Кредит DAMU':'кредит даму',
}
names=[]
for f in glob.glob('/home/box/agent-data/agents/*/profile.json'):
    n=json.load(open(f)).get('name')
    names.append(PROFILE_TO_OFFICE.get(n,n))
bots=json.load(open(S+'/bots.json'))
missing=[n for n in names if n not in bots]; extra=[n for n in bots if n not in names]
if missing: print('MISMATCH missing',missing,'extra',extra); sys.exit(1)
if extra: print('WARN office bots with no live profile',extra)
three=open(S+'/three.min.js').read()
i=three.index("'),"); three='void 0,'+three[i+3:]
app=open(S+'/app.js').read().replace('__BUILD__',str(build)).replace('__BOTS__',json.dumps(bots,ensure_ascii=False))
html=open(S+'/template.html').read().replace('/*THREE*/',lambda: None) if False else open(S+'/template.html').read()
html=html.replace('<script>/*THREE*/</script>','<script>'+three+'</script>').replace('<script>/*APP*/</script>','<script>'+app+'</script>')
open(D+'/index.html','w').write(html); open(D+'/version.txt','w').write(str(build)+'\n')
print('BUILD',build,len(names),'bots',len(html),'bytes')
