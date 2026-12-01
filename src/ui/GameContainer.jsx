import React, { Suspense, use, useCallback, useEffect, useRef, useState } from 'react';
import { startGame } from '../game';
import PokemonMenuOverlay from './PokemonMenuOverlay';

const fetchState = async (url) => {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Error al cargar el estado: ${response.status}`);
    }
    return response.json();
};

const mapPromise = fetchState('/data/gameState.json');

const ZONA_ACTUAL = { id: 'map01', nombre: 'Bosque Inicial', peligro: 'Bajo' };

function GameCanvas({ dataPromise, pausado, containerRef, children }) {
    const gameEngineRef = useRef(null);
    const pausadoRef = useRef(pausado);
    pausadoRef.current = pausado;

    const gameState = use(dataPromise);

    useEffect(() => {
        const controller = new AbortController();
        let mounted = true;

        const syncViewport = () => {
            if (!containerRef.current || !gameEngineRef.current) return;
            const { clientWidth, clientHeight } = containerRef.current;
            gameEngineRef.current.resizeViewport(clientWidth, clientHeight);
        };

        const observer = typeof ResizeObserver !== 'undefined'
            ? new ResizeObserver(syncViewport)
            : null;
        if (observer && containerRef.current) {
            observer.observe(containerRef.current);
        }

        startGame('gameCanvas', gameState, controller.signal)
            .then(engine => {
                if (!mounted || controller.signal.aborted) {
                    engine?.stop();
                    return;
                }
                gameEngineRef.current = engine;
                syncViewport();
                engine?.setPaused(pausadoRef.current);
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    console.error('Unable to start the game:', error);
                }
            });

        return () => {
            mounted = false;
            observer?.disconnect();
            controller.abort();
            gameEngineRef.current?.stop();
            gameEngineRef.current = null;
        };
    }, [gameState, containerRef]);

    useEffect(() => {
        gameEngineRef.current?.setPaused(pausado);
    }, [pausado]);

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

    const [enPartida, setEnPartida] = useState(true);
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [subVista, setSubVista] = useState(null);
    const [hp, setHp] = useState(100);
    const [nivel, setNivel] = useState(1);
    const [creditos, setCreditos] = useState(250);
    const [enCombate, setEnCombate] = useState(false);
    const [enemigoActual, setEnemigoActual] = useState(null);
    const [inventario, setInventario] = useState({
        pocion: 2,
        'super-pocion': 0,
        'nexus-ball': 3,
        antidoto: 1,
    });
    const [equipo, setEquipo] = useState([
        { nombre: 'Aquafin', nivel: 5, hp: 32, maxHp: 32 },
    ]);
    const [registro, setRegistro] = useState([
        'Bienvenido a Nexus. Pulsa MENU o ESC/M para abrir opciones.',
    ]);

    const juegoPausado = menuAbierto || subVista !== null || !enPartida;

    const agregarLog = useCallback((mensaje) => {
        setRegistro(prev => [mensaje, ...prev].slice(0, 10));
    }, []);

    useEffect(() => {
        if (!enPartida) return undefined;

        const handleKeyDown = (event) => {
            const tag = event.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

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
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [enPartida, subVista]);

    const handleToggleMenuBtn = () => {
        if (!enPartida) return;
        if (subVista !== null) {
            setSubVista(null);
            setMenuAbierto(false);
            return;
        }
        setMenuAbierto(prev => !prev);
    };

    const handleExplorar = () => {
        if (juegoPausado) return;
        if (enCombate) {
            agregarLog('Termina el combate actual antes de seguir explorando.');
            return;
        }
        agregarLog(`Explorando ${zonaActual}... Sin novedades en el sector.`);
    };

    const handleCombate = () => {
        if (juegoPausado) return;
        if (!enCombate) {
            setEnCombate(true);
            setEnemigoActual({ nombre: 'Voltrix Salvaje', nivel: nivel + 2, hp: 28 });
            agregarLog('Aparecio un Voltrix Salvaje. Combate iniciado.');
            return;
        }
        const danoRecibido = 12;
        setHp(prev => Math.max(10, prev - danoRecibido));
        setEnCombate(false);
        setEnemigoActual(null);
        setCreditos(prev => prev + 35);
        setNivel(prev => prev + 1);
        agregarLog(`Victoria en combate. +35 CR, -${danoRecibido} HP.`);
    };

    const handleCapturar = () => {
        if (juegoPausado) return;
        if (!enCombate || !enemigoActual) {
            agregarLog('Necesitas iniciar un combate para capturar.');
            return;
        }
        if ((inventario['nexus-ball'] || 0) <= 0) {
            agregarLog('No te quedan Nexus Balls. Visita la Tienda.');
            return;
        }
        setInventario(prev => ({ ...prev, 'nexus-ball': prev['nexus-ball'] - 1 }));
        setEquipo(prev => [
            ...prev,
            { nombre: enemigoActual.nombre, nivel: enemigoActual.nivel, hp: 28, maxHp: 28 },
        ]);
        setEnCombate(false);
        setEnemigoActual(null);
        agregarLog(`Capturaste a ${enemigoActual.nombre} y fue enviado a la Caja PC.`);
    };

    const handleUsarItem = (itemId) => {
        if ((inventario[itemId] || 0) <= 0) {
            agregarLog('No tienes unidades de ese objeto.');
            return;
        }
        if (itemId === 'pocion' || itemId === 'super-pocion') {
            const curacion = itemId === 'super-pocion' ? 70 : 30;
            if (hp >= 100) {
                agregarLog('Tu HP ya esta al maximo.');
                return;
            }
            setInventario(prev => ({ ...prev, [itemId]: prev[itemId] - 1 }));
            setHp(prev => Math.min(100, prev + curacion));
            agregarLog(`Usaste ${itemId === 'super-pocion' ? 'una Super Pocion' : 'una Pocion'} (+${curacion} HP).`);
            return;
        }
        setInventario(prev => ({ ...prev, [itemId]: prev[itemId] - 1 }));
        agregarLog(`${itemId === 'antidoto' ? 'Usaste un Antidoto.' : 'Usaste una Nexus Ball.'}`);
    };

    const handleComprarItem = (item) => {
        if (creditos < item.precio) return;
        setCreditos(prev => prev - item.precio);
        setInventario(prev => ({
            ...prev,
            [item.id]: (prev[item.id] || 0) + 1,
        }));
        agregarLog(`Compraste ${item.nombre} por ${item.precio} CR.`);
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
        agregarLog('Partida reanudada.');
    };

    if (!enPartida) {
        const criaturasCapturadas = equipo.length;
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
                            <span className={hp > 40 ? 'nes-text is-success' : 'nes-text is-error'}>{hp}/100</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>CREDITOS</span>
                            <span className="nes-text is-primary">{creditos} CR</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>CRIATURAS</span>
                            <span className="nes-text is-success">{criaturasCapturadas}</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>ZONA FINAL</span>
                            <span className="nes-text is-warning">{ZONA_ACTUAL.nombre}</span>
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
                            onClick={() => window.location.reload()}
                        >
                            NUEVA PARTIDA
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <Suspense fallback={<div className="nes-container is-dark">Cargando mapa...</div>}>
            <GameCanvas
                dataPromise={mapPromise}
                pausado={juegoPausado}
                containerRef={containerRef}
            >
                <div className="nexus-hud" aria-label="Estado del jugador">
                    <div className="nexus-hud-player">
                        <div className="nexus-hud-name">PLAYER1 <span>NV {nivel}</span></div>
                        <div className="nexus-hud-health-line">
                            <span className="nexus-hud-label">HP</span>
                            <progress className={`nes-progress ${hp > 40 ? 'is-success' : 'is-error'}`} value={hp} max="100"></progress>
                            <span className="nexus-hud-value">{hp}/100</span>
                        </div>
                        <div className="nexus-hud-xp"><span></span></div>
                    </div>
                    <div className="nexus-hud-stats">
                        <span>◆ {creditos} CR</span>
                        <span>⌖ {ZONA_ACTUAL.nombre}</span>
                    </div>
                    <div className="nexus-hud-items" aria-label="Objetos rápidos">
                        <span>✚ {inventario.pocion || 0}</span>
                        <span>✚✚ {inventario['super-pocion'] || 0}</span>
                        <span>◈ {inventario['nexus-ball'] || 0}</span>
                    </div>
                    {enCombate && <div className="nexus-hud-combat">⚠ COMBATE: {enemigoActual?.nombre}</div>}
                </div>

                {!menuAbierto && !subVista && (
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
                    nivel={nivel}
                    creditos={creditos}
                    zonaActual={ZONA_ACTUAL.id}
                    enCombate={enCombate}
                    enemigoActual={enemigoActual}
                    equipo={equipo}
                    inventario={inventario}
                    registro={registro}
                    juegoPausado={juegoPausado}
                    onOpenDex={() => {
                        setMenuAbierto(false);
                        setSubVista('dex');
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
                    onExplorar={handleExplorar}
                    onCombate={handleCombate}
                    onCapturar={handleCapturar}
                    onUsarItem={handleUsarItem}
                />
            </GameCanvas>
        </Suspense>
    );
}
