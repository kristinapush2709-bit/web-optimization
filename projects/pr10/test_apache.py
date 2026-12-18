from pathlib import Path
import os, pwd, grp, subprocess, http.client, time, json, shutil
root=Path(__file__).resolve().parent
run=root/'run'
run.mkdir(exist_ok=True)
apache=os.environ.get('APACHE_BIN') or shutil.which('apache2') or '/usr/sbin/apache2'
modules=os.environ.get('APACHE_MODULES','/usr/lib/apache2/modules')
port=int(os.environ.get('APACHE_PORT','18081'))
user=pwd.getpwuid(os.getuid()).pw_name
group=grp.getgrgid(os.getgid()).gr_name
if os.getuid()==0:
    user=group='www-data'
conf=(root/'apache.conf.template').read_text()
for k,v in {'ROOT':root,'RUN':run,'MODULES':modules,'PORT':port,'USER':user,'GROUP':group}.items():
    conf=conf.replace('@'+k+'@',str(v))
config=run/'apache.conf'
config.write_text(conf)
version=subprocess.check_output([apache,'-v'],text=True)
syntax=subprocess.check_output([apache,'-f',str(config),'-t'],stderr=subprocess.STDOUT,text=True)
virtual=subprocess.check_output([apache,'-f',str(config),'-S'],stderr=subprocess.STDOUT,text=True)
loaded=subprocess.check_output([apache,'-f',str(config),'-M'],stderr=subprocess.STDOUT,text=True)
print(version,syntax,virtual,loaded,flush=True)
def get(path,host='localhost'):
    c=http.client.HTTPConnection('127.0.0.1',port,timeout=4)
    try:
        c.request('GET',path,headers={'Host':host,'Connection':'close'})
        r=c.getresponse()
        return r.status,r.getheader('Location'),r.read().decode('utf-8','replace')
    finally:c.close()
with (run/'process.log').open('w') as log:
    p=subprocess.Popen([apache,'-f',str(config),'-DFOREGROUND'],stdout=log,stderr=log,start_new_session=True)
    try:
        for i in range(30):
            try:get('/');break
            except OSError:
                if p.poll() is not None: raise RuntimeError('Apache failed to start')
                time.sleep(.15)
        else: raise RuntimeError('Apache did not start')
        cases=[
            ('localhost','/',200,'Главная страница Apache',None),
            ('localhost','/~student/',200,'Каталог пользователя student',None),
            ('legacy.local','/',200,'Виртуальный хост legacy.local',None),
            ('legacy.local','/temporary',302,None,'/new.html'),
            ('legacy.local','/old.html',301,None,'/new.html'),
            ('legacy.local','/new.html',200,'Страница после перенаправления',None),
            ('legacy.local','/about',200,'Виртуальный хост legacy.local',None),
            ('legacy.local','/product/22',200,'Карточка маршрута № 22',None),
            ('legacy.local','/product/23',200,'Карточка маршрута № 23',None),
            ('legacy.local','/product/999',404,None,None),
        ]
        rows=[]
        for host,path,want,needle,target in cases:
            status,loc,body=get(path,host)
            assert status==want and (needle is None or needle in body) and (target is None or (loc and loc.endswith(target))), (host,path,status,loc,body[:300])
            row={'host':host,'path':path,'status':status,'location':loc,'marker':needle}
            rows.append(row);print(row,flush=True)
        (run/'results.json').write_text(json.dumps({'version':version,'syntax':syntax,'virtual_hosts':virtual,'modules':loaded,'cases':rows},ensure_ascii=False,indent=2))
    finally:
        p.terminate()
        try:p.wait(timeout=5)
        except subprocess.TimeoutExpired:p.kill();p.wait()
