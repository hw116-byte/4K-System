# read_poh.py : READ ONLY. Open Parts Order History in the main JLCONE tab and print its text. Clicks nothing.
import json, time, sys, urllib.request, websocket
tabs = json.load(urllib.request.urlopen('http://127.0.0.1:9333/json', timeout=5))
t = [x for x in tabs if x['id'].startswith('AA20BD5D')][0]
ws = websocket.create_connection(t['webSocketDebuggerUrl'], timeout=90, origin='http://127.0.0.1:9333'); n = [0]
def ev(js):
    n[0] += 1; ws.send(json.dumps(dict(id=n[0], method='Runtime.evaluate', params=dict(expression=js, returnByValue=True))))
    while True:
        m = json.loads(ws.recv())
        if m.get('id') == n[0]: return m.get('result', {}).get('result', {}).get('value')
print('was at', ev('location.href'))
U = 'https://jlcpcb.com/user-center/smtPrivateLibrary/partsOrderHistory/'
if 'partsOrderHistory' not in (ev('location.href') or ''):
    ev("location.href='%s'; 1" % U)
else:
    ev("location.reload(); 1")
for i in range(20):
    time.sleep(2)
    txt = ev('document.body.innerText') or ''
    if 'COB' in txt and 'Parts Order History' in txt: break
time.sleep(3)
txt = ev('document.body.innerText') or ''
open('poh_text.txt', 'w').write(txt)
print('now at', ev('location.href'), '| chars', len(txt))
