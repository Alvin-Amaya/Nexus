"""Prueba E2E en Chromium headless: carga cada mapa DENTRO de NEXUS (index.html?map=...).
Uso: python3 tools/test_maps.py [carpeta_capturas]"""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHOTS = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
os.makedirs(SHOTS, exist_ok=True)
PORT = 8123; BASE = f'http://localhost:{PORT}'
KNOWN_404 = ('loaders.js', 'characters.js')   # referenciados por index.html desde antes; no existen
MAPS = json.load(open(os.path.join(ROOT, 'src/data/maps/maps.json')))

RED_BBOX = """() => {
  const c = document.getElementById('gameCanvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let x0=1e9,y0=1e9,x1=-1,y1=-1, colors=new Set();
  for (let i=0;i<d.length;i+=4){ const k=(d[i]<<16)|(d[i+1]<<8)|d[i+2]; if(colors.size<5000) colors.add(k);
    if(d[i]===255&&d[i+1]===0&&d[i+2]===0){const p=i/4,x=p%c.width,y=(p/c.width)|0; x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);} }
  return {bbox: x1<0?null:[x0,y0,x1,y1], colors: colors.size};
}"""

HASH = """() => { const c=document.getElementById('gameCanvas'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let h=0; for(let i=0;i<d.length;i+=4){ if(d[i]===255&&d[i+1]===0&&d[i+2]===0) continue; h=(h*31+d[i]+d[i+1]*7+d[i+2]*13)>>>0; } return h; }"""

ANALYZE = """async (name) => {
  const { mapLoader } = await import('/gameEngine/mapLoader.js');
  const m = mapLoader.maps[name]; const W=m.width,H=m.height,t=m.tileSize;
  const sc=Math.floor(m.spawn.x/t), sr=Math.floor(m.spawn.y/t);
  const solid=(c,r)=>c<0||r<0||c>=W||r>=H||m.solid[r*W+c]===1;
  let free3=0; for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++) if(!solid(sc+dc,sr+dr)) free3++;
  const seen=new Uint8Array(W*H), q=[[sc,sr]]; seen[sr*W+sc]=1; let reach=0, edge=new Set();
  while(q.length){const [c,r]=q.pop(); reach++; if(c==0)edge.add('W'); if(r==0)edge.add('N'); if(c==W-1)edge.add('E'); if(r==H-1)edge.add('S');
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dc,nr=r+dr; if(solid(nc,nr)||seen[nr*W+nc])continue; seen[nr*W+nc]=1;q.push([nc,nr]);}}
  let walk=0; for(let i=0;i<m.solid.length;i++) if(!m.solid[i]) walk++;
  return {spawn:[m.spawn.x,m.spawn.y], spawnTile:[sc,sr], spawnSolid:solid(sc,sr), free3x3:free3, size:[W,H], tileSize:t,
          walkable:walk, reachable:reach, edges:[...edge].sort().join(''), layers:m.layers.map(l=>l.name), tilesets:m.tilesets.map(s=>s.name)};
}"""

COLLIDE = """async (name) => {
  const { mapLoader } = await import('/gameEngine/mapLoader.js'); const { Stage } = await import('/gameEngine/gameEngine.js');
  const map = mapLoader.maps[name]; const stage = new Stage(map);
  let dir=[0,0]; let seed=12345; const rnd=()=> (seed=(seed*1664525+1013904223)>>>0)/4294967296;
  const player = { x: map.spawn.x, y: map.spawn.y, update(dt){ this.x += dir[0]*100*dt; this.y += dir[1]*100*dt; }, draw(){} };
  stage.player = player; stage.entities = [player];
  let inside=0, blockedFrames=0, minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
  for (const dt of [1/60, 0.5]) {                     // dt normal y dt enorme (pestaña en segundo plano)
    for (let i=0;i<30000;i++){ if(i%90===0) dir=dirs[(rnd()*8)|0];
      const px=player.x,py=player.y; stage.update(dt);
      if (stage.boxBlocked(player.x, player.y)) inside++;
      if (player.x===px && player.y===py) blockedFrames++;
      minX=Math.min(minX,player.x);maxX=Math.max(maxX,player.x);minY=Math.min(minY,player.y);maxY=Math.max(maxY,player.y); } }
  return { inside, blockedFrames, bounds:[minX,minY,maxX,maxY], world:[map.pixelWidth,map.pixelHeight] };
}"""

BAKE = """async (name) => {
  const { mapLoader } = await import('/gameEngine/mapLoader.js'); const { bakeTileLayers } = await import('/gameEngine/tileRenderer.js');
  return bakeTileLayers(mapLoader.maps[name]).toDataURL('image/png');
}"""

def open_page(browser, url, route=None):
    page = browser.new_page(viewport={'width': 800, 'height': 600})
    errs, fails = [], []
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    page.on('response', lambda r: fails.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    page.on('requestfailed', lambda r: fails.append(r.url))
    if route: page.route(*route)
    page.goto(url)
    return page, errs, fails

def real_errors(errs):
    return list(errs)

results = {}
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--directory', os.path.join(ROOT, 'src')],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
ok_all = True
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name in MAPS['maps']:
            page, errs, fails = open_page(browser, f'{BASE}/index.html?map={name}')
            page.wait_for_function("async (n) => { const m = await import('/gameEngine/mapLoader.js'); return !!m.mapLoader.maps[n]; }", arg=name, timeout=15000)
            page.wait_for_timeout(600)
            info = page.evaluate(ANALYZE, name)
            canvas = page.evaluate(RED_BBOX)
            page.locator('#gameCanvas').screenshot(path=f'{SHOTS}/{name}_spawn.png')
            # posición esperada del jugador en pantalla (cámara centrada y limitada a los bordes del mapa)
            t = info['tileSize']; mw, mh = info['size'][0] * t, info['size'][1] * t
            camx = max(0, min(info['spawn'][0] + t / 2 - 320, mw - 640)); camy = max(0, min(info['spawn'][1] + t / 2 - 240, mh - 480))
            exp = [round(info['spawn'][0] - camx), round(info['spawn'][1] - camy)]
            got = canvas['bbox']
            pos_ok = got is not None and abs(got[0] - exp[0]) <= 1 and abs(got[1] - exp[1]) <= 1 and got[2] - got[0] == 31
            # mover al jugador: la cámara debe seguirlo (el fondo se desplaza; el jugador sigue visible)
            hash0 = page.evaluate(HASH)
            vk = 'ArrowUp' if info['spawnTile'][1] > info['size'][1] / 2 else 'ArrowDown'   # hacia el centro del mapa
            page.keyboard.down('ArrowRight'); page.keyboard.down(vk); page.wait_for_timeout(1500)
            page.keyboard.up('ArrowRight'); page.keyboard.up(vk); page.wait_for_timeout(200)
            moved = page.evaluate(RED_BBOX)
            page.locator('#gameCanvas').screenshot(path=f'{SHOTS}/{name}_moved.png')
            open(f'{SHOTS}/{name}_full.png', 'wb').write(__import__('base64').b64decode(page.evaluate(BAKE, name).split(',')[1]))
            col = page.evaluate(COLLIDE, name)
            col_ok = col['inside'] == 0 and col['blockedFrames'] > 100 and col['bounds'][0] >= 0 and col['bounds'][1] >= 0 \
                     and col['bounds'][2] <= col['world'][0] - 32 and col['bounds'][3] <= col['world'][1] - 32
            # E2E: mantener ArrowUp 10 s (>altura del mapa): el jugador debe quedar detenido y visible
            page.reload(); page.wait_for_function("async (n) => { const m = await import('/gameEngine/mapLoader.js'); return !!m.mapLoader.maps[n]; }", arg=name)
            page.wait_for_timeout(500)
            page.keyboard.down('ArrowUp'); page.wait_for_timeout(10000)
            a = page.evaluate(RED_BBOX); h1 = page.evaluate(HASH); page.wait_for_timeout(500)
            b = page.evaluate(RED_BBOX); h2 = page.evaluate(HASH); page.keyboard.up('ArrowUp')
            page.locator('#gameCanvas').screenshot(path=f'{SHOTS}/{name}_blocked.png')
            e2e_ok = a['bbox'] is not None and a['bbox'] == b['bbox'] and h1 == h2
            errs_real = real_errors(errs)
            checks = {
              'carga sin errores': not errs_real and not [f for f in fails if not any(k in f for k in KNOWN_404)],
              'spawn en tile transitable': not info['spawnSolid'] and info['free3x3'] >= 5,
              'jugador dibujado donde se espera': pos_ok,
              'canvas con arte (>12 colores)': canvas['colors'] > 12,
              'la cámara sigue al jugador (fondo se desplaza, jugador visible)': moved['bbox'] is not None and page.evaluate(HASH) != hash0,
              'colisiones (simulación 60k pasos, dt normal y gigante): nunca dentro de tile sólida ni fuera del mapa': col_ok,
              'colisiones E2E: ArrowUp 10 s termina detenido contra un obstáculo/borde': e2e_ok,
              'área alcanzable >= 40% de lo transitable': info['reachable'] >= 0.4 * info['walkable'],
            }
            ok = all(checks.values()); ok_all &= ok
            results[name] = {'ok': ok, 'checks': checks, 'info': info, 'player_bbox_spawn': got, 'expected_xy': exp,
                             'player_bbox_after_move': moved['bbox'], 'collision_sim': col, 'console_errors': errs_real, 'http_errors_ignorados(preexistentes)': [f for f in fails if any(k in f for k in KNOWN_404)],
                             'http_errors_nuevos': [f for f in fails if not any(k in f for k in KNOWN_404)]}
            page.close()

        # --- mapa heredado (map01.json) sigue funcionando ---
        page, errs, fails = open_page(browser, f'{BASE}/index.html?map=test')
        page.wait_for_function("async () => { const m = await import('/gameEngine/mapLoader.js'); return !!m.mapLoader.maps['test']; }", timeout=15000)
        page.wait_for_timeout(500); page.locator('#gameCanvas').screenshot(path=f'{SHOTS}/legacy_test.png')
        bb = page.evaluate(RED_BBOX)
        results['legacy:test'] = {'ok': not real_errors(errs) and bb['bbox'] == [0, 0, 31, 31], 'player_bbox': bb['bbox'], 'errors': real_errors(errs)}
        ok_all &= results['legacy:test']['ok']; page.close()

        # --- errores: mapa inexistente / imagen que falla / JSON roto ---
        def err_case(label, url, route=None, expect=''):
            global ok_all
            page, errs, fails = open_page(browser, url, route)
            page.wait_for_timeout(1500)
            page.locator('#gameCanvas').screenshot(path=f'{SHOTS}/error_{label}.png')
            px = page.evaluate("""() => { const c=document.getElementById('gameCanvas'); const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                     let n=0; for(let i=0;i<d.length;i+=4) if(d[i]===255&&d[i+1]===107&&d[i+2]===107) n++; return n; }""")
            ok = px > 20 and any(expect in e for e in errs)
            results['error:' + label] = {'ok': ok, 'error_text_pixels': px, 'console': [e for e in errs if expect in e][:1]}
            ok_all &= ok; page.close()
        err_case('mapa_inexistente', f'{BASE}/index.html?map=noexiste', expect='Map noexiste not found')
        err_case('imagen_rota', f'{BASE}/index.html?map=santuario',
                 route=('**/roguelikeSheet_transparent.png', lambda r: r.abort()), expect='Failed to load image')
        err_case('json_404', f'{BASE}/index.html?map=bosque',
                 route=('**/bosque.json', lambda r: r.fulfill(status=404, body='nope')), expect='Failed to load map')
        browser.close()
finally:
    server.terminate()

print(json.dumps(results, indent=1, ensure_ascii=False))
print('\nRESULTADO GLOBAL:', 'TODO OK' if ok_all else 'HAY FALLOS')
sys.exit(0 if ok_all else 1)
