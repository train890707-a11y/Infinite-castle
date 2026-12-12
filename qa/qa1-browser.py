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
    ctx=browser.new_context(); normal=ctx.new_page(); normal.goto(url+'index.html?v=02310'); normal.wait_for_timeout(1000)
    # Seed a disposable production IndexedDB with a sentinel in a separate store record.
    normal.evaluate('''async()=>{const db=await new Promise((ok,no)=>{let r=indexedDB.open('InfiniteCastleGame',1);r.onsuccess=()=>ok(r.result);r.onerror=no});await new Promise((ok,no)=>{let t=db.transaction('saves','readwrite');t.objectStore('saves').put({gold:'987654321',marker:'QA-isolation-sentinel'},'qa-isolation-sentinel');t.oncomplete=ok;t.onerror=no});db.close()}''')
    snapshot='''async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('InfiniteCastleGame',1);r.onsuccess=()=>ok(r.result);r.onerror=no});const v=await new Promise((ok,no)=>{const t=db.transaction('saves');const r=t.objectStore('saves').getAll();r.onsuccess=()=>ok(r.result);r.onerror=no});db.close();return JSON.stringify(v)}'''
    before=normal.evaluate(snapshot);normal.close()
    qa=ctx.new_page();errors=[];qa.on('pageerror',lambda e:errors.append(str(e)));qa.goto(url+'qa/index.html?v=02310qa');qa.locator('#slot12').wait_for()
    check('independent QA entry', 'V0.2.31 QA' in qa.title())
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
    check('production IndexedDB unchanged byte-for-byte',qa.evaluate(snapshot)==before)
    check('browser no page errors',not errors)
    browser.close()
server.shutdown();print(json.dumps({'passed':sum(x['pass'] for x in results),'failed':sum(not x['pass'] for x in results),'results':results},ensure_ascii=False,indent=2))
