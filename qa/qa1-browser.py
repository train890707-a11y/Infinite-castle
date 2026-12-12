"""Disposable Chromium profile; never accesses a user's browser. Run from repository root."""
import json, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/game/'
results=[]
def check(name,condition):
    results.append({'name':name,'pass':bool(condition)})
    if not condition: raise AssertionError(name)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    ctx=browser.new_context(); normal=ctx.new_page(); normal.goto(url+'index.html?v=02520r1'); normal.wait_for_timeout(1000)
    # Seed a disposable production IndexedDB with a sentinel in a separate store record.
    normal.evaluate('''async()=>{const db=await new Promise((ok,no)=>{let r=indexedDB.open('InfiniteCastleGame',1);r.onsuccess=()=>ok(r.result);r.onerror=no});await new Promise((ok,no)=>{let t=db.transaction('saves','readwrite');t.objectStore('saves').put({gold:'987654321',marker:'QA-isolation-sentinel'},'qa-isolation-sentinel');t.oncomplete=ok;t.onerror=no});db.close()}''')
    snapshot='''async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('InfiniteCastleGame',1);r.onsuccess=()=>ok(r.result);r.onerror=no});const v=await new Promise((ok,no)=>{const t=db.transaction('saves');const r=t.objectStore('saves').getAll();r.onsuccess=()=>ok(r.result);r.onerror=no});db.close();return JSON.stringify(v)}'''
    before=normal.evaluate(snapshot);normal.close()
    qa=ctx.new_page();errors=[];qa.on('pageerror',lambda e:errors.append(str(e)));qa.goto(url+'qa/index.html?v=02520r1qa');qa.locator('#slot12').wait_for()
    check('independent QA entry', 'V0.2.52-r1 QA' in qa.title())
    qa.fill('#wave','70');qa.select_option('#enemy','E001');qa.fill('#mp','123');qa.fill('#gold','12345');qa.fill('#count','1');qa.select_option('#slot2','CHR025');qa.fill('#level2','5');qa.select_option('#slot4','CHR026');qa.select_option('#slot3','FAC15');qa.click('#save');qa.wait_for_function("document.getElementById('message').textContent.includes('已保存')")
    qa.reload();qa.locator('#slot12').wait_for();qa.wait_for_function("document.getElementById('slot2').value==='CHR025'")
    check('QA configuration persists',qa.input_value('#wave')=='70' and qa.input_value('#level2')=='5' and qa.input_value('#gold')=='12345')
    qa.click('#start');qa.wait_for_function("document.getElementById('state').textContent.length>0")
    state=lambda:json.loads(qa.locator('#state').inner_text())
    check('explicit initial MP',state()['magic']['mp']==123)
    check('golem level applied',state()['golem']['max']>260)
    check('custom enemy',state()['enemies'][0]['template']['id']=='E001')
    qa.click('#step');check('single engine tick',state()['time']==20)
    qa.get_by_role('button',name='水晶能量釋放',exact=False).click();check('real golem skill',state()['golem']['shield']>0 and state()['magic']['mp']<123)
    qa.click('#play');qa.wait_for_timeout(300);qa.click('#pause');t=state()['time'];qa.wait_for_timeout(100);check('pause stops time',state()['time']==t and t>20)
    qa.click('#quit');check('quit logged','quit' in qa.locator('#log').inner_text())
    qa.select_option('#enemy','B001');qa.click('#start');qa.wait_for_function("JSON.parse(document.getElementById('state').textContent).enemies[0].template.id==='B001'");check('Boss and limit',state()['enemies'][0]['template']['boss'])
    qa.click('#reset');qa.wait_for_function("document.getElementById('message').textContent.includes('已重置')");check('QA reset clears battle',qa.locator('#state').inner_text()=='')
    qa.reload();qa.locator('#slot12').wait_for();check('QA reset clears persisted settings',qa.input_value('#wave')=='30' and qa.input_value('#gold')=='10000')
    # Exact Dot defect: verify actual painted pixels, not just the state.
    for i in range(1,13):
        qa.select_option(f'#slot{i}','');qa.fill(f'#level{i}','1')
    for slot,unit in {1:'CHR002',2:'CHR014',4:'CHR017',6:'CHR022',8:'CHR023',12:'CHR025',7:'CHR001',3:'FAC01'}.items():
        qa.select_option(f'#slot{slot}',unit)
    qa.fill('#wave','70');qa.select_option('#enemy','E001');qa.fill('#mp','100');qa.fill('#gold','0');qa.fill('#count','3')
    qa.click('#start');qa.wait_for_function("JSON.parse(document.getElementById('state').textContent).time===0")
    qa.evaluate("()=>{for(let i=0;i<459;i++)document.getElementById('step').click()}")
    s=state();check('W70 exact same-x 9180ms combat state',s['time']==9180 and s['zombie']['x']==s['golem']['x'] and abs(s['zombie']['hp']-143.2415796072414)<1e-9 and s['golem']['hp']==260)
    pixels=qa.evaluate("""()=>{const cv=document.getElementById('field'),s=JSON.parse(document.getElementById('state').textContent),w=cv.clientWidth,h=cv.clientHeight,px=s.zombie.x*w*.95/100,bx=Math.max(1,Math.min(w-25,px-12)),c=cv.getContext('2d'),color=(x,y)=>Array.from(c.getImageData(Math.floor(x*cv.width/w),Math.floor(y*cv.height/h),1,1).data).slice(0,3),z=180+18+2*42+30,g=180+18+5*42+30;return {h,zGreen:color(bx+2,z+2),zEmpty:color(bx+20,z+2),gGreen:color(bx+20,g+2)}}""")
    check('two separate canvas HP bars have correct short and full painted pixels',pixels['h']==450 and pixels['zGreen']==[103,211,145] and pixels['zEmpty']==[66,44,44] and pixels['gGreen']==[103,211,145])
    qa.evaluate("()=>{for(let i=0;i<30;i++)document.getElementById('step').click()}")
    check('9780ms zombie dead with separate text',state()['time']==9780 and state()['zombie']['hp']==0 and '殭屍 HP 0 / 320（失去戰力）' in qa.locator('#frontHP').inner_text())
    qa.click('#reset');qa.wait_for_function("document.getElementById('message').textContent.includes('已重置')")
    check('R1 canvas reset removes rows',qa.locator('#field').get_attribute('height')=='180' and qa.locator('#frontHP').inner_text()=='')
    check('production IndexedDB unchanged byte-for-byte',qa.evaluate(snapshot)==before)
    check('browser no page errors',not errors)
    browser.close()
server.shutdown();print(json.dumps({'passed':sum(x['pass'] for x in results),'failed':sum(not x['pass'] for x in results),'results':results},ensure_ascii=False,indent=2))
