#!/usr/bin/env python3
"""Comprobación OPCIONAL de la integración: arranca el motor real de Nexus + las criaturas reales + este
inventario en un SANDBOX TEMPORAL (copias; no toca tus carpetas) y verifica el flujo completo en Chromium.

Uso:
  python3 tools/integration_check/run.py --nexus RUTA/Nexus-master/src --creatures RUTA/Nexus_Creatures
Requiere: Python 3, playwright (pip install playwright && playwright install chromium).
El sandbox sigue los pasos del README: engineLink.js de las criaturas se reemplaza (solo en la copia) por
`export { Entity } from '../gameEngine/gameEngine.js';`.
"""
import argparse, functools, http.server, os, shutil, sys, tempfile, threading

HERE = os.path.dirname(os.path.abspath(__file__))
PKG = os.path.dirname(os.path.dirname(HERE))


def build_sandbox(nexus_src, creatures_pkg):
    box = tempfile.mkdtemp(prefix='nexus_integration_')
    src = os.path.join(box, 'src')
    shutil.copytree(nexus_src, src)
    shutil.copytree(os.path.join(creatures_pkg, 'creatures'), os.path.join(src, 'creatures'))
    shutil.copytree(os.path.join(creatures_pkg, 'assets', 'sprites'), os.path.join(src, 'assets', 'sprites'), dirs_exist_ok=True)
    open(os.path.join(src, 'creatures', 'engineLink.js'), 'w').write("export { Entity } from '../gameEngine/gameEngine.js';\n")
    inv = os.path.join(src, 'inventory'); os.makedirs(inv)
    shutil.copytree(os.path.join(PKG, 'src'), os.path.join(inv, 'src')); shutil.copytree(os.path.join(PKG, 'assets'), os.path.join(inv, 'assets'))
    shutil.copy(os.path.join(HERE, 'test.html'), os.path.join(src, 'test.html'))
    return box, src


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--nexus', required=True); ap.add_argument('--creatures', required=True)
    ap.add_argument('--screenshots', default=None, help='carpeta donde guardar capturas (opcional)')
    a = ap.parse_args()
    box, src = build_sandbox(a.nexus, a.creatures)
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args): pass
    handler = functools.partial(Quiet, directory=src)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler); port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    from playwright.sync_api import sync_playwright
    res, errs = [], []

    def check(name, cond, extra=''):
        res.append(bool(cond)); print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else f'  {extra}'))

    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 900, 'height': 700})
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/test.html')
        pg.wait_for_function('window.ready===true || window.initError', timeout=20000)
        if pg.evaluate('window.initError'): print(pg.evaluate('window.initError')); sys.exit(1)
        pg.wait_for_timeout(500); pg.evaluate("document.getElementById('gameCanvas').focus()")
        ev = pg.evaluate

        def free_spawn(cid, dx, dy):   # crea la criatura en la primera posición libre cercana al jugador
            return ev("""([cid, dx, dy]) => { const {player, stage, spawnCreature} = T; const z = spawnCreature(stage, cid, player.x, player.y);
                const offs = [[dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy], [0, 80], [0, -80], [80, 0], [-80, 0], [40, 40], [-40, -40]];
                const clear = (ox, oy) => {   // posición libre Y camino libre (sin muros) hasta el jugador
                    if (z.blocked(player.x + ox, player.y + oy)) return false;
                    for (let k = 1; k <= 10; k++) if (stage.isSolid(player.x + 16 + ox * k / 10, player.y + 16 + oy * k / 10)) return false;
                    return true; };
                for (const [ox, oy] of offs) { if (clear(ox, oy)) { z.x = player.x + ox; z.y = player.y + oy; break; } }
                z.home = { x: z.cx, y: z.cy }; return T.last = z && cid; }""", [cid, dx, dy])

        x0 = ev('T.player.x'); pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(400); pg.keyboard.up('ArrowRight')
        check('el jugador se mueve con el inventario cerrado', ev('T.player.x') > x0 + 20)
        pg.keyboard.press('i'); pg.wait_for_timeout(300)
        check('la tecla I abre el inventario', ev('T.inv.ui.isOpen'))
        x2 = ev('T.player.x'); pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(300); pg.keyboard.up('ArrowRight')
        check('el mundo se pausa con el inventario abierto', abs(ev('T.player.x') - x2) < 0.01 and ev('T.inv.ui.tab') == 1)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        check('Esc cierra el inventario', not ev('T.inv.ui.isOpen'))

        free_spawn('zenits', 60, 0); ev("T.z = T.stage.entities[T.stage.entities.length - 1]"); pg.wait_for_timeout(3000)
        check('una criatura real daña al jugador (takeDamage -> PlayerVitals)', ev('T.inv.vitals.hp') < 100,
              str(ev("(() => { const z = T.z, p = T.player; return {id: z.id, state: z.state, pos: [z.x | 0, z.y | 0], player: [p.x | 0, p.y | 0], hp: T.inv.vitals.hp, open: T.inv.ui.isOpen}; })()")))
        check('player.hp refleja la salud', ev('T.player.hp === T.inv.vitals.hp'))

        ev("T.Status.apply(T.player, {slow: 0.5, duration: 30}); T.inv.inventory.add('balm', 1)")
        check('la ralentización real de las criaturas se detecta como estado', ev("T.inv.vitals.hasStatus('slow') && T.player.speed === 50"))
        r = ev("(() => { const r = T.inv.controller.use('balm', {kind: 'player'}); return [r.ok, T.player.speed, T.player.__nxSlow === undefined]; })()")
        check('el Bálsamo cura la ralentización y restaura player.speed', r == [True, 100, True], r)
        ev("T.inv.inventory.add('vigor_tonic', 1); T.inv.controller.use('vigor_tonic')"); pg.wait_for_timeout(200)
        check('el Tónico de Vigor sube player.speed ×1.3', abs(ev('T.player.speed') - 130) < 0.01)
        ev('T.inv.effects.clear()'); pg.wait_for_timeout(200)
        check('...y al caducar vuelve a 100', abs(ev('T.player.speed') - 100) < 0.01)

        ev("T.inv.inventory.add('capsule_nexus', 3); T.inv.vitals.setHp(100); T.z.hostile = false")
        check('getCaptureTarget encuentra a la criatura real', ev("(T.inv.controller.game.getCaptureTarget() || {}).id") == 'zenits')
        r = ev("(() => { const r = T.inv.controller.use('capsule_nexus'); return [r.ok, r.capture && r.capture.success, T.inv.roster.party.map(m => m.speciesId)]; })()")
        check('captura real con la Cápsula Nexus', r[0] and r[1] and r[2] == ['zenits'], r)
        before = ev("T.inv.inventory.count('moss_fiber') + T.inv.inventory.count('potion_small') + T.inv.inventory.count('capsule_basic')")
        pg.wait_for_timeout(1300)
        check('la criatura capturada desaparece del mundo', ev('!T.stage.entities.includes(T.z)'))
        check('capturada: no suelta botín (no hay evento de muerte)', ev("T.inv.inventory.count('moss_fiber') + T.inv.inventory.count('potion_small') + T.inv.inventory.count('capsule_basic')") == before)

        r = ev("""(() => { const {player, stage, spawnCreature} = T; const f = spawnCreature(stage, 'fenrir', player.x + 60, player.y + 60);
            const a = T.inv.controller.use('capsule_nexus', {creature: f}); f.hp = Math.round(f.maxHp * 0.2);
            const b = T.inv.controller.use('capsule_nexus', {creature: f}); return [a.reason, b.ok && b.capture.success, T.inv.inventory.count('capsule_nexus')]; })()""")
        check('Fenrir sano rechaza la cápsula; con 20 % de vida se captura', r[0] == 'boss_too_healthy' and r[1] is True and r[2] == 1, r)
        r = ev("""(() => { const {player, stage, spawnCreature} = T; const a = spawnCreature(stage, 'aurelio', player.x + 80, player.y);
            const x = T.inv.controller.use('capsule_nexus', {creature: a}); return [x.reason, T.inv.inventory.count('capsule_nexus')]; })()""")
        check('Aurelio no se puede capturar y la cápsula no se gasta', r == ['not_capturable', 1], r)
        r = ev("""(() => { const {player, stage, spawnCreature} = T; const l = spawnCreature(stage, 'luminan', player.x + 100, player.y - 100);
            l.takeDamage(99999, player); return [l.dead, T.inv.inventory.count('core_luminan'), T.inv.inventory.count('eternal_wax') >= 2]; })()""")
        check('derrotar a Luminan da su Núcleo y Cera Eterna', r[0] and r[1] == 1 and r[2], r)
        r = ev("""(async () => { const m = await import('./creatures/index.js'); const i = await import('./inventory/src/index.js');
            return m.CREATURE_REGISTRY.map(e => e.id).filter(id => !i.defaultCatalog.has(id) || !(id in i.DROP_TABLES)); })()""")
        check('las 25 criaturas reales están en el catálogo y las tablas de botín', r == [], r)
        ev("T.inv.inventory.add('return_stone', 1); T.inv.controller.use('return_stone')")
        check('la Piedra de Retorno llega al manejador del juego', ev('window.homeCalled === true'))
        ev("(() => { const {inv} = T; inv.roster.add({id: 'ignis', name: 'Ignis', hp: 6, maxHp: 10}); inv.vitals.setHp(55); inv.ui.setTab(1); inv.ui.open(); })()"); pg.wait_for_timeout(600)
        if a.screenshots:
            os.makedirs(a.screenshots, exist_ok=True); pg.screenshot(path=os.path.join(a.screenshots, 'inventario_en_nexus_real.png'))
        b.close()
    check('sin errores de consola', not errs, errs[:3])
    shutil.rmtree(box, ignore_errors=True)
    print(f'\n{sum(res)}/{len(res)} comprobaciones OK')
    sys.exit(0 if all(res) else 1)


if __name__ == '__main__':
    main()
