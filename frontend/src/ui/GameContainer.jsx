import React, { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { startGame, changeMap } from '../game';
import PokemonMenuOverlay from './PokemonMenuOverlay';
import LoginScreen from './LoginScreen';
import { api, session, onUnauthorized } from '../api/client';
import { bossInRange } from '../creatures/nexusIntegration';
import CombatOverlay from './CombatOverlay';
import { Status } from '../creatures/Effects';

const BASE_SPEED = 100;

function GameCanvas({ dataPromise, pausado, containerRef, engineRef, hooks, children }) {
    const pausadoRef = useRef(pausado);
    pausadoRef.current = pausado;

    const gameState = use(dataPromise);

    useEffect(() => {
        if (!gameState) return undefined; // el error de carga lo muestra GameContainer
        const controller = new AbortController();
        let mounted = true;

        const syncViewport = () => {
            if (!containerRef.current || !engineRef.current) return;
            const { clientWidth, clientHeight } = containerRef.current;
            engineRef.current.resizeViewport(clientWidth, clientHeight);
        };

        const observer = typeof ResizeObserver !== 'undefined'
            ? new ResizeObserver(syncViewport)
            : null;
        if (observer && containerRef.current) {
            observer.observe(containerRef.current);
        }

        startGame('gameCanvas', gameState, controller.signal, hooks)
            .then(engine => {
                if (!mounted || controller.signal.aborted) {
                    engine?.stop();
                    return;
                }
                engineRef.current = engine;
                // Solo en desarrollo: acceso al motor desde la consola / pruebas E2E.
                if (import.meta.env.DEV) window.__nexusEngine = engine;
                syncViewport();
                engine?.setPaused(pausadoRef.current);
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    console.error('Unable to start the game:', error);
                    hooks.onError?.(error);
                }
            });

        return () => {
            mounted = false;
            observer?.disconnect();
            controller.abort();
            engineRef.current?.stop();
            engineRef.current = null;
        };
    }, [gameState, containerRef, engineRef, hooks]);

    useEffect(() => {
        engineRef.current?.setPaused(pausado);
    }, [pausado, engineRef]);

    return (
        <div ref={containerRef} id="game-container">
            <canvas
                id="gameCanvas"
                width="640"
                height="480"
            ></canvas>

            <div id="ui-layer">
                {children}
            </div>
        </div>
    );
}

export default function GameContainer() {
    const containerRef = useRef(null);
    const engineRef = useRef(null);

    // --- Sesión y estado del backend ---
    const [auth, setAuth] = useState(session.token ? 'ready' : 'anon');
    const [authNotice, setAuthNotice] = useState(null);
    const [mapPromise, setMapPromise] = useState(() => (session.token ? api.me() : null));
    const [estado, setEstado] = useState(null);          // última respuesta de GET /players/me
    const [errorCarga, setErrorCarga] = useState(null);
    const [cargando, setCargando] = useState(false);     // acción en curso contra la API

    // --- GUI (sin cambios respecto a Nexus-ui) ---
    const [enPartida, setEnPartida] = useState(true);
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [subVista, setSubVista] = useState(null);
    const [registro, setRegistro] = useState([
        'Bienvenido a Nexus. Pulsa MENU o ESC/M para abrir opciones.',
    ]);

    // --- Juego ---
    const [batalla, setBatalla] = useState(null);          // combate activo (estado del servidor)
    const [resultado, setResultado] = useState(null);      // combate terminado, pendiente de cerrar
    const [avisoCombate, setAvisoCombate] = useState(null);
    const [catalogoObjetos, setCatalogoObjetos] = useState(null);
    const [catalogoCriaturas, setCatalogoCriaturas] = useState([]);
    const [coleccion, setColeccion] = useState([]);
    const [mapasMundo, setMapasMundo] = useState([]);
    const encounterEntityRef = useRef(null);
    const estadoRef = useRef(null);
    estadoRef.current = estado;

    const juegoPausado = menuAbierto || subVista !== null || !enPartida || Boolean(batalla) || Boolean(resultado);
    // use() no debe recibir un promise rechazado (no hay ErrorBoundary): los errores se
    // muestran con la pantalla de error de abajo.
    const safeMapPromise = useMemo(() => (mapPromise ? mapPromise.catch(() => null) : null), [mapPromise]);

    const agregarLog = useCallback((mensaje) => {
        setRegistro(prev => [mensaje, ...prev].slice(0, 10));
    }, []);

    const cerrarSesion = useCallback((aviso = null) => {
        session.clear();
        engineRef.current?.stop();
        engineRef.current = null;
        setEstado(null);
        setMapPromise(null);
        setBatalla(null);
        setAuthNotice(aviso);
        setAuth('anon');
    }, []);

    useEffect(() => {
        onUnauthorized(message => cerrarSesion(`Sesion finalizada: ${message}`));
    }, [cerrarSesion]);

    // Estado inicial de la sesión (el mismo promise que consume GameCanvas con use()).
    useEffect(() => {
        if (!mapPromise) return undefined;
        let alive = true;
        mapPromise
            .then(data => { if (alive) { setEstado(data); setErrorCarga(null); } })
            .catch(error => { if (alive) setErrorCarga(error.message); });
        return () => { alive = false; };
    }, [mapPromise]);

    // Historial del backend en el registro de la GUI y catálogo de objetos.
    useEffect(() => {
        if (auth !== 'ready' || !estado) return;
        api.history(8).then(entries => {
            if (entries?.length) setRegistro(entries.map(e => e.message));
        }).catch(() => {});
        if (!catalogoObjetos) api.itemCatalog().then(setCatalogoObjetos).catch(error => agregarLog(error.message));
        // Reanudar un combate abierto (o abrir el de un encuentro pendiente) tras recargar o volver a entrar.
        if (estado.activeBattleId) api.activeBattle().then(data => { if (data) setBatalla(data); }).catch(() => {});
        else if (estado.encounter) abrirCombateRef.current?.(estado.encounter.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [auth, estado?.player?.id]);

    // --- Sincronización con el motor Canvas ---
    const applyPlayerEffects = useCallback((data) => {
        const stagePlayer = engineRef.current?.currentStage?.player;
        if (!stagePlayer || !data) return;
        const speed = data.player.activeEffects?.speed;
        const base = BASE_SPEED * (speed && speed.until > Date.now() ? speed.multiplier : 1);
        if (stagePlayer.__nxBaseSpeed !== undefined) stagePlayer.__nxBaseSpeed = base;
        else stagePlayer.speed = base;
    }, []);

    // Refresca el estado del jugador; si el backend cambió de mapa, cambia el Stage.
    const refrescar = useCallback(async ({ snap = false, state = null } = {}) => {
        const data = state ?? await api.me();
        const prev = estadoRef.current;
        setEstado(data);
        const engine = engineRef.current;
        if (engine) {
            engine.gameState = data;
            if (!prev || prev.map.id !== data.map.id) {
                engine.setPaused(true);
                try {
                    await changeMap(engine, data);
                    agregarLog(`Llegaste a ${data.map.name}.`);
                } finally {
                    engine.setPaused(juegoPausadoRef.current);
                }
            } else if (snap && engine.currentStage?.player) {
                engine.currentStage.player.snapTo(data.player.position.tileX, data.player.position.tileY);
            }
        }
        applyPlayerEffects(data);
        return data;
    }, [agregarLog, applyPlayerEffects]);

    const juegoPausadoRef = useRef(juegoPausado);
    juegoPausadoRef.current = juegoPausado;

    // --- Combate por turnos: el servidor decide cuándo hay encuentro y resuelve cada turno ---
    const abrirCombateRef = useRef(null);
    const encuentroEnCurso = useRef(false);
    const bloqueoJefe = useRef(0);
    const abrirCombate = useCallback(async (encounterId) => {
        if (encuentroEnCurso.current) return null;
        encuentroEnCurso.current = true;
        try {
            let data;
            try { data = await api.startBattle(encounterId); }
            catch (error) {
                if (error.status !== 409) throw error;
                data = await api.activeBattle();       // ya había un combate abierto: se reanuda
                if (!data) throw error;
            }
            setAvisoCombate(null);
            setMenuAbierto(false);
            setSubVista(null);
            if (data.status !== 'active') {
                // El servidor ya resolvió el combate (p. ej. los enemigos actuaron primero y el equipo cayó).
                setBatalla(null);
                setResultado(data);
                bloqueoJefe.current = Date.now() + 6000;
                await refrescar({ state: data.state ?? null });
                return data;
            }
            setResultado(null);
            setBatalla(data);
            const lider = data.enemies[0];
            agregarLog(data.enemies.length > 1
                ? `¡${data.enemies.length} enemigos aparecen! (${data.enemies.map(e => e.name).join(', ')})`
                : `¡${lider.name} (NV ${lider.level}) aparece!`);
            return data;
        } catch (error) {
            agregarLog(error.message);
            return null;
        } finally {
            encuentroEnCurso.current = false;
        }
    }, [agregarLog, refrescar]);
    abrirCombateRef.current = abrirCombate;

    // Cola de movimientos: cada casilla recorrida se valida en POST /players/me/move.
    const moveQueue = useRef(Promise.resolve());
    const moveGeneration = useRef(0);
    const onPlayerStep = useCallback((tileX, tileY) => {
        const generation = moveGeneration.current;
        moveQueue.current = moveQueue.current.then(async () => {
            if (generation !== moveGeneration.current) return;
            try {
                const result = await api.move(tileX, tileY);
                if (result.transition) {
                    moveGeneration.current += 1;
                    await refrescar({ state: result.state });
                    return;
                }
                if (result.sealedPortal) {
                    agregarLog(`${result.sealedPortal.label} esta sellado: abrirlo cuesta ${result.sealedPortal.energyCost} de energia. Pulsa E para abrirlo.`);
                }
                // Encuentro aleatorio decidido por el servidor al recorrer casillas.
                if (result.encounter) {
                    if (result.state) setEstado(result.state);
                    await abrirCombateRef.current(result.encounter.id);
                    return;
                }
                // Jefe estático: acercarse a su zona lo activa (el backend valida la posición).
                const actual = estadoRef.current;
                const boss = actual && Date.now() > bloqueoJefe.current && !juegoPausadoRef.current ? bossInRange(actual.map.bosses, tileX, tileY) : null;
                if (boss && !actual.encounter) {
                    try {
                        const enc = await api.encounterCreature(boss.code);
                        agregarLog(`¡${enc.encounter.name} bloquea tu camino!`);
                        if (enc.state) setEstado(enc.state);
                        await abrirCombateRef.current(enc.encounter.id);
                    } catch (error) {
                        if (error.status !== 409 && error.status !== 400) agregarLog(error.message);
                        bloqueoJefe.current = Date.now() + 5000;
                    }
                }
            } catch (error) {
                if (generation !== moveGeneration.current) return;
                moveGeneration.current += 1;
                agregarLog(error.message);
                try { await refrescar({ snap: true }); } catch (e) { agregarLog(e.message); }
            }
        });
    }, [agregarLog, refrescar]);

    const stageCleanup = useRef(null);
    const hooks = useMemo(() => ({
        onPlayerStep: (x, y) => onPlayerStepRef.current(x, y),
        onStageReady: () => {
            encounterEntityRef.current = null;
            applyPlayerEffects(estadoRef.current);
        },
        onError: error => setErrorCarga(error.message)
    }), [applyPlayerEffects]);
    const onPlayerStepRef = useRef(onPlayerStep);
    onPlayerStepRef.current = onPlayerStep;
    useEffect(() => () => stageCleanup.current?.(), []);

    // --- Teclado (sin cambios) + E para activar un portal ---
    useEffect(() => {
        if (!enPartida) return undefined;

        const handleKeyDown = (event) => {
            const tag = event.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (batalla || resultado) return; // el combate se resuelve desde su propio menú
            if (event.key === 'Escape' || event.key === 'm' || event.key === 'M') {
                event.preventDefault();
                if (subVista !== null) {
                    if (event.key === 'Escape') {
                        setSubVista(null);
                        setMenuAbierto(true);
                    } else {
                        setSubVista(null);
                        setMenuAbierto(false);
                    }
                    return;
                }
                setMenuAbierto(prev => !prev);
            }

            if ((event.key === 'e' || event.key === 'E') && !juegoPausado) {
                const player = engineRef.current?.currentStage?.player;
                const portal = player && engineRef.current.currentStage.portalAt(player.tileX, player.tileY);
                if (portal) {
                    moveQueue.current = moveQueue.current.then(async () => {
                        try {
                            const abierto = await api.activatePortal(portal.id);
                            if (abierto?.energySpent) agregarLog(`Abriste el portal con ${abierto.energySpent} de energia.`);
                            moveGeneration.current += 1;
                            await refrescar();
                        } catch (error) {
                            agregarLog(error.message);
                        }
                    });
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [enPartida, subVista, juegoPausado, refrescar, agregarLog, batalla, resultado]);

    // --- Datos derivados para la GUI ---
    const player = estado?.player;
    const hp = player?.health ?? 0;
    const maxHp = player?.maxHealth ?? 100;
    const nivel = player?.level ?? 1;
    const creditos = player?.money ?? 0;
    const equipo = player?.squad ?? [];
    const encuentro = estado?.encounter ?? null;
    const enCombate = Boolean(encuentro);
    const enemigoActual = encuentro ? {
        ...encuentro,
        nombre: encuentro.name,
        nivel: encuentro.level,
        hp: batalla?.enemy?.health ?? encuentro.health,
        maxHp: encuentro.maxHealth
    } : null;
    const inventario = useMemo(() => Object.fromEntries((player?.items ?? []).map(i => [i.code, i.quantity])), [player]);
    const zonaActual = estado ? { id: estado.map.id, nombre: estado.map.name, servicios: estado.map.hasServices } : { id: '', nombre: '...', servicios: false };
    const contar = filter => (player?.items ?? []).filter(filter).reduce((sum, i) => sum + i.quantity, 0);
    const pociones = inventario.potion || 0;
    const otrasCuraciones = contar(i => i.type === 'healing' && i.code !== 'potion');
    const capsulas = contar(i => i.type === 'capture');
    const xpPct = player ? Math.min(100, Math.round((player.experience / player.experienceToNext) * 100)) : 0;

    // --- Acciones contra la API ---
    const ejecutar = useCallback(async (accion) => {
        if (cargando) return null;
        setCargando(true);
        try {
            return await accion();
        } catch (error) {
            agregarLog(error.message);
            return null;
        } finally {
            setCargando(false);
        }
    }, [cargando, agregarLog]);

    // Quita del mapa al jefe derrotado (el servidor ya no lo enviará en map.bosses).
    const retirarJefe = useCallback((code) => {
        const creatures = engineRef.current?.currentStage?.creatures ?? [];
        creatures.filter(c => c.bossCode === code).forEach(c => { c.dead = true; c.deathTime = 0; });
    }, []);

    const handleExplorar = () => ejecutar(async () => {
        if (batalla || resultado) return;
        const result = await api.explore();
        if (result.event === 'nothing') agregarLog(`Explorando ${zonaActual.nombre}... ${result.message}`);
        if (result.event === 'item') agregarLog(result.item.quantityAdded ? `Encontraste ${result.item.name}.` : `Encontraste ${result.item.name}, pero no te cabe.`);
        if (result.state) await refrescar({ state: result.state }); else await refrescar();
        if (result.event === 'creature') {
            setSubVista(null); setMenuAbierto(false);
            await abrirCombate(result.encounter.id);
        }
    });

    // Envía la acción elegida (aliado + acción + objetivo). El servidor valida el turno y resuelve
    // también los turnos enemigos; la respuesta trae el estado completo del combate y del jugador.
    const accionCombate = async (payload) => {
        if (!batalla || cargando) return;
        setCargando(true);
        setAvisoCombate(null);
        try {
            const data = await api.battleAction(batalla.id, payload);
            if (data.status === 'active') {
                setBatalla(data);
            } else {
                setBatalla(null);
                setResultado(data);
                bloqueoJefe.current = Date.now() + 6000;
                if (data.bossDefeated) data.enemies.forEach(e => retirarJefe(e.code));
                if (data.energy) agregarLog(`Ganaste ${data.energy} de energia.`);
                if (data.key) agregarLog(`¡Obtuviste ${data.key.name}!`);
                if (data.springRestored) agregarLog('¡El manantial ha sido restaurado!');
                if (data.defeat) agregarLog(data.defeat.message);
            }
            await refrescar({ state: data.state ?? null });
        } catch (error) {
            setAvisoCombate(error.message);
        } finally {
            setCargando(false);
        }
    };

    const cerrarResultado = () => { setResultado(null); setAvisoCombate(null); };

    const handleSubirNivel = (criatura) => ejecutar(async () => {
        const data = await api.levelUp(criatura.id);
        agregarLog(`${criatura.nombre} subio al nivel ${data.level} (-${data.cost} de energia).`);
        setColeccion(await api.collection());
        await refrescar();
    });

    const handleCurarCriatura = (criatura) => ejecutar(async () => {
        const data = await api.healCreature(criatura.id);
        agregarLog(data.message || `${criatura.nombre} fue curada.`);
        setColeccion(await api.collection());
        await refrescar({ state: data.state ?? null });
    });

    const handlePuertaFinal = () => ejecutar(async () => {
        const result = await api.finalBoss();
        agregarLog(`La puerta del santuario se abre... ${result.encounter.name} (NV ${result.encounter.level}) te espera.`);
        await refrescar({ state: result.state ?? null });
        setSubVista(null); setMenuAbierto(false);
        await abrirCombate(result.encounter.id);
    });

    const handleUsarItem = (itemCode, creatureId = null) => ejecutar(async () => {
        const stagePlayer = engineRef.current?.currentStage?.player;
        const statuses = stagePlayer && Status.isSlowed(stagePlayer) ? ['slow'] : [];
        const data = await api.useItem(itemCode, creatureId, statuses);
        agregarLog(data.message);
        if (data.cured?.includes('slow') && stagePlayer && stagePlayer.__nxBaseSpeed !== undefined) {
            stagePlayer.speed = stagePlayer.__nxBaseSpeed;
            delete stagePlayer.__nxBaseSpeed;
            delete stagePlayer.__nxSlow;
        }
        if (data.buff) agregarLog(`Efecto activo: ${data.buff.stat} x${data.buff.multiplier} (${data.buff.duration} s).`);
        await refrescar();
        if (data.buff?.stat === 'speed') setTimeout(() => applyPlayerEffects(estadoRef.current), data.buff.duration * 1000 + 50);
    });

    const handleTirarItem = (itemCode) => ejecutar(async () => {
        const data = await api.discard(itemCode, 1);
        agregarLog(`Tiraste 1 unidad. Quedan ${data.remaining}.`);
        await refrescar();
    });

    const handleComprarItem = (item) => ejecutar(async () => {
        if (creditos < item.price) return;
        const data = await api.buy(item.code, 1);
        agregarLog(`Compraste ${item.name} por ${data.spent} de energia.`);
        await refrescar();
    });

    const handleCurarEquipo = () => ejecutar(async () => {
        const data = await api.heal();
        agregarLog(data.message);
        await refrescar();
    });

    const cargarDex = useCallback(() => ejecutar(async () => {
        const [catalogo, propias] = await Promise.all([api.catalog(), api.collection()]);
        setCatalogoCriaturas(catalogo);
        setColeccion(propias);
    }), [ejecutar]);

    const handleSquad = (criatura, activo) => ejecutar(async () => {
        await api.setSquad(criatura.id, activo);
        agregarLog(activo ? `${criatura.nombre} se unio al equipo.` : `${criatura.nombre} paso a la Caja PC.`);
        setColeccion(await api.collection());
        await refrescar();
    });

    const handleRenombrar = (criatura, apodo) => ejecutar(async () => {
        await api.rename(criatura.id, apodo ? apodo : null);
        setColeccion(await api.collection());
        await refrescar();
    });

    const handleLiberar = (criatura) => ejecutar(async () => {
        const data = await api.release(criatura.id);
        agregarLog(`Sacrificaste a ${criatura.nombre} y recuperaste ${data.energy} de energia.`);
        setColeccion(await api.collection());
        await refrescar();
    });

    const cargarMapas = useCallback(() => {
        api.maps().then(setMapasMundo).catch(error => agregarLog(error.message));
    }, [agregarLog]);

    const handleToggleMenuBtn = () => {
        if (!enPartida) return;
        if (subVista !== null) {
            setSubVista(null);
            setMenuAbierto(false);
            return;
        }
        setMenuAbierto(prev => !prev);
    };

    const handleSalir = () => {
        setMenuAbierto(false);
        setSubVista(null);
        setEnPartida(false);
    };

    const handleIniciarPartida = () => {
        setEnPartida(true);
        setMenuAbierto(false);
        setSubVista(null);
        setMapPromise(api.me());
        agregarLog('Partida reanudada.');
    };

    const reintentar = () => {
        setErrorCarga(null);
        setMapPromise(api.me());
    };

    // --- Pantallas ---
    if (auth !== 'ready') {
        return (
            <LoginScreen
                notice={authNotice}
                onAuthenticated={() => {
                    setAuthNotice(null);
                    setEnPartida(true);
                    setRegistro(['Bienvenido a Nexus. Pulsa MENU o ESC/M para abrir opciones.']);
                    setMapPromise(api.me());
                    setAuth('ready');
                }}
            />
        );
    }

    if (errorCarga) {
        return (
            <div className="nexus-title-screen-wrap">
                <div className="nes-container is-dark with-title nexus-title-screen">
                    <p className="title">NEXUS 8-BIT</p>
                    <p className="nexus-small-text nes-text is-error" role="alert">{errorCarga}</p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '20px' }}>
                        <button type="button" className="nes-btn is-primary" onClick={reintentar}>REINTENTAR</button>
                        <button type="button" className="nes-btn is-error" onClick={() => cerrarSesion()}>CERRAR SESION</button>
                    </div>
                </div>
            </div>
        );
    }

    if (!enPartida) {
        const criaturasCapturadas = player?.creatures?.length ?? 0;
        return (
            <div className="nexus-title-screen-wrap">
                <div className="nes-container is-dark with-title nexus-title-screen">
                    <p className="title">NEXUS 8-BIT</p>

                    <div className="nexus-exit-stats">
                        <div className="nexus-stat-row">
                            <span>NIVEL ALCANZADO</span>
                            <span className="nes-text is-warning">{nivel}</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>HP FINAL</span>
                            <span className={hp > maxHp * 0.4 ? 'nes-text is-success' : 'nes-text is-error'}>{hp}/{maxHp}</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>CREDITOS</span>
                            <span className="nes-text is-primary">{creditos} ENERGIA</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>CRIATURAS</span>
                            <span className="nes-text is-success">{criaturasCapturadas}</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>ZONA FINAL</span>
                            <span className="nes-text is-warning">{zonaActual.nombre}</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '20px' }}>
                        <button
                            type="button"
                            className="nes-btn is-primary"
                            onClick={handleIniciarPartida}
                        >
                            CONTINUAR
                        </button>
                        <button
                            type="button"
                            className="nes-btn is-error"
                            onClick={() => cerrarSesion()}
                        >
                            NUEVA PARTIDA
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!mapPromise) return null;

    return (
        <Suspense fallback={<div className="nes-container is-dark">Cargando mapa...</div>}>
            <GameCanvas
                dataPromise={safeMapPromise}
                pausado={juegoPausado}
                containerRef={containerRef}
                engineRef={engineRef}
                hooks={hooks}
            >
                <div className="nexus-hud" aria-label="Estado del jugador">
                    <div className="nexus-hud-player">
                        <div className="nexus-hud-name">{(player?.name ?? 'PLAYER1').toUpperCase()} <span>NV {nivel}</span></div>
                        <div className="nexus-hud-health-line">
                            <span className="nexus-hud-label">HP</span>
                            <progress className={`nes-progress ${hp > maxHp * 0.4 ? 'is-success' : 'is-error'}`} value={hp} max={maxHp}></progress>
                            <span className="nexus-hud-value">{hp}/{maxHp}</span>
                        </div>
                        <div className="nexus-hud-xp"><span style={{ width: `${xpPct}%` }}></span></div>
                    </div>
                    <div className="nexus-hud-stats">
                        <span>◆ {creditos} ENERGIA</span>
                        <span>⌖ {zonaActual.nombre}</span>
                    </div>
                    <div className="nexus-hud-items" aria-label="Objetos rápidos">
                        <span>✚ {pociones}</span>
                        <span>✚✚ {otrasCuraciones}</span>
                        <span>◈ {capsulas}</span>
                    </div>
                    {enCombate && <div className="nexus-hud-combat">⚠ COMBATE: {enemigoActual?.nombre}</div>}
                </div>

                {!menuAbierto && !subVista && !batalla && !resultado && (
                    <div className="nexus-menu-trigger-wrap">
                        <button
                            type="button"
                            className="nes-btn is-warning nexus-menu-trigger"
                            onClick={handleToggleMenuBtn}
                        >
                            MENU
                        </button>
                        <div className="nexus-key-hint">ESC / M</div>
                    </div>
                )}

                <PokemonMenuOverlay
                    menuAbierto={menuAbierto}
                    subVista={subVista}
                    hp={hp}
                    maxHp={maxHp}
                    nivel={nivel}
                    creditos={creditos}
                    jugador={player}
                    zonaActual={zonaActual}
                    enCombate={enCombate}
                    enemigoActual={enemigoActual}
                    equipo={equipo}
                    coleccion={coleccion}
                    catalogoCriaturas={catalogoCriaturas}
                    inventario={inventario}
                    objetos={player?.items ?? []}
                    catalogoObjetos={catalogoObjetos}
                    mapasMundo={mapasMundo}
                    registro={registro}
                    juegoPausado={cargando}
                    onOpenDex={() => {
                        setMenuAbierto(false);
                        setSubVista('dex');
                        cargarDex();
                    }}
                    onOpenTienda={() => {
                        setMenuAbierto(false);
                        setSubVista('tienda');
                    }}
                    onOpenInventario={() => {
                        setMenuAbierto(false);
                        setSubVista('inventario');
                    }}
                    onOpenPanelPrincipal={() => {
                        setMenuAbierto(false);
                        setSubVista('panel');
                        cargarMapas();
                    }}
                    onContinuar={() => {
                        setMenuAbierto(false);
                        setSubVista(null);
                    }}
                    onSalir={handleSalir}
                    onVolverMenu={() => {
                        setSubVista(null);
                        setMenuAbierto(true);
                    }}
                    onComprarItem={handleComprarItem}
                    onCurarEquipo={handleCurarEquipo}
                    onExplorar={handleExplorar}
                    onUsarItem={handleUsarItem}
                    onTirarItem={handleTirarItem}
                    onSquad={handleSquad}
                    onRenombrar={handleRenombrar}
                    onLiberar={handleLiberar}
                    onSubirNivel={handleSubirNivel}
                    onCurarCriatura={handleCurarCriatura}
                    onPuertaFinal={handlePuertaFinal}
                    historia={estado?.story}
                    mapa={estado?.map}
                />

                {(batalla || resultado) && (
                    <CombatOverlay
                        batalla={batalla}
                        resultado={resultado}
                        objetos={player?.items ?? []}
                        energia={creditos}
                        cargando={cargando}
                        aviso={avisoCombate}
                        onAccion={accionCombate}
                        onCerrar={cerrarResultado}
                    />
                )}
            </GameCanvas>
        </Suspense>
    );
}
