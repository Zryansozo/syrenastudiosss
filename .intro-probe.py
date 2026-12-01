import json, subprocess, tempfile, time, threading, sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.request import urlopen
import websocket

class SlowSite(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw): super().__init__(*args,directory='dist',**kw)
 def log_message(self,*args):pass
 def do_GET(self):
  if self.path=='/videos/services/s6.mp4':time.sleep(4)
  if self.path.startswith('/assets/postcardStage-'):time.sleep(2)
  if self.path in ['/services','/faq','/contact']:self.path='/index.html'
  super().do_GET()

server=ThreadingHTTPServer(('127.0.0.1',0),SlowSite)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(server.server_port)
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
 chrome=subprocess.Popen([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless=new','--no-first-run','--remote-debugging-port=0','--remote-allow-origins=*','--enable-unsafe-swiftshader','--user-data-dir='+profile,'about:blank'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
 try:
  file=Path(profile)/'DevToolsActivePort'
  for _ in range(150):
   if file.exists():break
   time.sleep(.1)
  port=file.read_text().splitlines()[0]
  targets=json.load(urlopen('http://127.0.0.1:'+port+'/json'))
  ws=websocket.create_connection(next(t['webSocketDebuggerUrl'] for t in targets if t['type']=='page'),timeout=65,suppress_origin=True)
  def cmd(method,**params):
   ws.send(json.dumps(dict(id=1,method=method,params=params)))
   while True:
    m=json.loads(ws.recv())
    if m.get('method')=='Runtime.exceptionThrown':raise RuntimeError(m['params'])
    if m.get('id')==1:
     if 'error' in m:raise RuntimeError(m)
     return m['result']
  def js(expr):
   result=cmd('Runtime.evaluate',expression=expr,returnByValue=True,awaitPromise=True)
   if 'exceptionDetails' in result:raise RuntimeError(result)
   return result['result'].get('value')
  cmd('Page.enable');cmd('Runtime.enable');cmd('Network.enable');cmd('Network.setBlockedURLs',urls=['*fonts.googleapis.com*','*fonts.gstatic.com*'])
  cmd('Page.addScriptToEvaluateOnNewDocument',source="""
    window.audit={seen:false,release:null,imageDuringLoad:false};const a=window.audit;
    new MutationObserver(()=>{
     let intro=document.querySelector('[data-site-intro]'),card=document.querySelector('[data-postcard-state]');
     if(intro)a.seen=true;
     if(card?.dataset.postcardState==='loading'&&card.querySelector('img'))a.imageDuringLoad=true;
     if(a.seen&&!intro&&!a.release){const r=performance.getEntriesByType('resource');a.release={at:performance.now(),card:card?.dataset.postcardState,films:r.filter(e=>e.name.endsWith('.mp4')).map(e=>[e.name.split('/').pop(),e.encodedBodySize,e.responseEnd]),failed:r.filter(e=>e.responseStatus>=400).map(e=>e.name)};}
    }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-postcard-state']});""")
  for case in ['desktop','mobile','failedWebGL']:
   cmd('Network.clearBrowserCache')
   cmd('Emulation.setDeviceMetricsOverride',width=390 if case=='mobile' else 1280,height=800,deviceScaleFactor=1,mobile=case=='mobile')
   cmd('Emulation.setEmulatedMedia',features=[{'name':'prefers-reduced-motion','value':'reduce' if case=='mobile' else 'no-preference'}])
   if case=='failedWebGL':cmd('Page.addScriptToEvaluateOnNewDocument',source="const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args)}")
   print('Navigate',case,cmd('Page.navigate',url=origin+'/?test='+case),flush=True)
   for i in range(200):
    audit=js('window.audit')
    if audit and audit['release']:break
    time.sleep(.2)
   assert audit and audit['release'],(case,audit,js("[location.href,document.title,document.body?.innerText?.slice(0,300),performance.getEntriesByType('resource').length,document.querySelector('[data-postcard-state]')?.dataset.postcardState]"))
   release=audit['release'];assert not audit['imageDuringLoad'] and not release['failed'],audit
   assert release['card']==('fallback' if case=='failedWebGL' else 'ready'),audit
   assert len(release['films'])==6 and all(size==(Path('public/videos/services')/name).stat().st_size for name,size,end in release['films']),audit
   print(case,release['card'],'all six films fully received, placeholder flash:',audit['imageDuringLoad'],'release after last film (ms)',round(release['at']-max(e[2] for e in release['films'])),flush=True)
   if case=='desktop':
    js("document.querySelector('a[href=\"/services\"]').click()")
    for i in range(80):
     if js("!!document.querySelector('[data-sea-trigger]')"):break
     time.sleep(.15)
    js("document.querySelector('[data-sea-trigger]').click()")
    for i in range(100):
     if js("document.querySelector('[data-sea-trigger]').parentElement.dataset.state==='playing'"):break
     time.sleep(.15)
    assert js("document.querySelector('video').src.startsWith('blob:') && !document.querySelector('video').paused")
    print('Services played the preloaded local film.',flush=True)
  cmd('Browser.close')
 finally:
  try:chrome.wait(timeout=4)
  except subprocess.TimeoutExpired:chrome.terminate()
  server.shutdown()
