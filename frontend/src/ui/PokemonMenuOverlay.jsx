import React, { useState, useEffect, useRef } from 'react';
import CreatureSprite from './CreatureSprite';
import ItemIcon from './ItemIcon';
import { describeEffect } from '../inventory/describe';

// Los catálogos (Dex, Tienda, Inventario) vienen del backend:
//   GET /creatures/catalog · GET /creatures/collection · GET /items/catalog · GET /players/me
const ROLE_TAG = { boss: 'JEFE', guardian: 'PROTECTOR' };
const SHOP_CATEGORIES = ['healing', 'capsule', 'special'];

const efectoTexto = item => describeEffect({ effect: item.effect, capture: item.captureProfile }).join(' · ');
const estadoDex = entry => (entry.captured ? 'Capturado' : entry.seen ? 'Visto' : 'No visto');
const nombreCriatura = c => c.nickname || c.species?.name || c.name;

export default function PokemonMenuOverlay({
    menuAbierto,
    subVista,
    hp,
    maxHp = 100,
    nivel,
    creditos,
    jugador,
    zonaActual,
    enCombate,
    enemigoActual,
    equipo,
    coleccion = [],
    catalogoCriaturas = [],
    inventario,
    objetos = [],
    catalogoObjetos,
    mapasMundo = [],
    registro,
    juegoPausado,
    onOpenDex,
    onOpenTienda,
    onOpenPanelPrincipal,
    onOpenInventario,
    onContinuar,
    onSalir,
    onVolverMenu,
    onComprarItem,
    onCurarEquipo,
    onExplorar,
    onUsarItem,
    onTirarItem,
    onSquad,
    onRenombrar,
    onLiberar,
    onSubirNivel,
    onCurarCriatura,
    mapa,
    onPuertaFinal,
    historia,
}) {
    const [dexTab, setDexTab] = useState('dex');
    const [tiendaTab, setTiendaTab] = useState('healing');
    const [invTab, setInvTab] = useState('healing');
    const [objetoDestino, setObjetoDestino] = useState(null);
    const [apodoEditando, setApodoEditando] = useState(null);
    const [apodoTexto, setApodoTexto] = useState('');
    const logRef = useRef(null);

    useEffect(() => {
        if (logRef.current) {
            logRef.current.scrollTop = 0;
        }
    }, [registro]);

    useEffect(() => {
        setObjetoDestino(null);
    }, [subVista]);

    if (!menuAbierto && !subVista) {
        return null;
    }

    const categorias = catalogoObjetos?.categories ?? [];

    if (subVista === 'dex') {
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Dex y Caja PC">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">DEX / CAJA PC</p>

                    <div className="nexus-tabs">
                        <button
                            type="button"
                            className={`nes-btn ${dexTab === 'dex' ? 'is-primary' : ''}`}
                            onClick={() => setDexTab('dex')}
                        >
                            DEX
                        </button>
                        <button
                            type="button"
                            className={`nes-btn ${dexTab === 'caja' ? 'is-primary' : ''}`}
                            onClick={() => setDexTab('caja')}
                        >
                            CAJA PC ({coleccion.length})
                        </button>
                    </div>

                    {dexTab === 'dex' ? (
                        <div>
                            {catalogoCriaturas.length === 0 && (
                                <p className="nexus-small-text nes-text is-disabled">{juegoPausado ? 'Cargando catalogo...' : 'No hay especies registradas.'}</p>
                            )}
                            {catalogoCriaturas.map(entry => (
                                <div key={entry.id} className="nexus-item-row">
                                    <span className="nexus-dex-entry">
                                        {entry.code && <CreatureSprite code={entry.code} size={32} title={entry.name} />}
                                        <span>
                                            #{String(entry.id).padStart(3, '0')} {entry.name} ({(entry.types || [entry.type]).join('/')})
                                            {entry.kind === 'variante' && <span className="nes-text is-primary"> VARIANTE</span>}
                                            {ROLE_TAG[entry.role] && <span className="nes-text is-error"> {ROLE_TAG[entry.role]}</span>}
                                        </span>
                                    </span>
                                    <span className="nes-text is-warning">[{estadoDex(entry)}]</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div>
                            {coleccion.length === 0 ? (
                                <p className="nexus-small-text nes-text is-disabled">
                                    No hay criaturas en la Caja PC todavia.
                                </p>
                            ) : (
                                coleccion.map(criatura => {
                                    const nombre = nombreCriatura(criatura);
                                    const muerta = Boolean(criatura.isDead);
                                    const herida = !muerta && criatura.health < criatura.maxHealth;
                                    const estadoTxt = muerta ? 'MUERTA' : criatura.health <= criatura.maxHealth * 0.5 ? 'DEBIL' : 'VIVA';
                                    const estadoCls = muerta ? 'nes-text is-error' : estadoTxt === 'DEBIL' ? 'nes-text is-warning' : 'nes-text is-success';
                                    return (
                                        <div key={criatura.id} className="nexus-item-row" data-testid={`creature-${criatura.id}`} style={muerta ? { opacity: 0.6 } : undefined}>
                                            <span className="nexus-dex-entry">
                                                {criatura.species?.code && <CreatureSprite code={criatura.species.code} size={32} title={criatura.species.name} />}
                                                <span>
                                                    {apodoEditando === criatura.id ? (
                                                        <input className="nes-input is-dark" style={{ fontSize: '8px', width: '130px' }} value={apodoTexto} maxLength={80}
                                                            onChange={e => setApodoTexto(e.target.value)} aria-label="Apodo" />
                                                    ) : nombre} - NV {criatura.level}
                                                    <span className={estadoCls}> [{estadoTxt}]</span>
                                                    {!muerta && <span className={criatura.inSquad ? 'nes-text is-primary' : 'nes-text is-disabled'}> {criatura.inSquad ? '[EQUIPO]' : '[CAJA]'}</span>}
                                                    <br />
                                                    <span className="nes-text is-success">HP {criatura.health}/{criatura.maxHealth}</span>
                                                    <span className="nes-text is-warning"> ENERGIA {criatura.energy}</span>
                                                    <span> ATQ {criatura.attack} DEF {criatura.defense}</span>
                                                    {muerta && <><br /><span className="nexus-small-text nes-text is-error">Murio en combate: no se puede curar, subir de nivel ni usar. Parte de su energia ya volvio a ti.</span></>}
                                                </span>
                                            </span>
                                            <span className="nexus-row-actions">
                                                {!muerta && (apodoEditando === criatura.id ? (
                                                    <>
                                                        <button type="button" className="nes-btn is-success" disabled={juegoPausado}
                                                            onClick={() => { onRenombrar({ ...criatura, nombre }, apodoTexto.trim()); setApodoEditando(null); }}>OK</button>
                                                        <button type="button" className="nes-btn" onClick={() => setApodoEditando(null)}>X</button>
                                                    </>
                                                ) : (
                                                    <button type="button" className="nes-btn" disabled={juegoPausado}
                                                        onClick={() => { setApodoEditando(criatura.id); setApodoTexto(criatura.nickname || ''); }}>APODO</button>
                                                ))}
                                                {!muerta && (
                                                    <button type="button" className={`nes-btn ${criatura.inSquad ? 'is-warning' : 'is-primary'}`} disabled={juegoPausado}
                                                        onClick={() => onSquad({ ...criatura, nombre }, !criatura.inSquad)}>
                                                        {criatura.inSquad ? 'A CAJA' : 'A EQUIPO'}
                                                    </button>
                                                )}
                                                {herida && (
                                                    <button type="button" className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-warning'}`} disabled={juegoPausado}
                                                        title="Gratis junto al manantial del Santuario; en otro lugar cuesta energia"
                                                        onClick={() => onCurarCriatura({ ...criatura, nombre })}>CURAR ({criatura.healCost})</button>
                                                )}
                                                {!muerta && (
                                                    <button type="button" className={`nes-btn ${juegoPausado || (jugador?.money ?? 0) < criatura.levelUpCost ? 'is-disabled' : 'is-success'}`}
                                                        disabled={juegoPausado || (jugador?.money ?? 0) < criatura.levelUpCost}
                                                        title={`Subir de nivel cuesta ${criatura.levelUpCost} de energia`}
                                                        onClick={() => onSubirNivel({ ...criatura, nombre })}>NIVEL+ ({criatura.levelUpCost})</button>
                                                )}
                                                <button type="button" className="nes-btn is-error" disabled={juegoPausado}
                                                    title={muerta ? 'Quitar de la lista (sin reembolso)' : `Sacrificar devuelve ${criatura.sacrificeEnergy} de energia y libera un espacio`}
                                                    onClick={() => onLiberar({ ...criatura, nombre })}>{muerta ? 'DESCARTAR' : `SACRIFICAR (+${criatura.sacrificeEnergy})`}</button>
                                            </span>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
                        <button type="button" className="nes-btn" onClick={onVolverMenu}>
                            VOLVER
                        </button>
                        <button type="button" className="nes-btn is-success" onClick={onContinuar}>
                            CONTINUAR
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (subVista === 'tienda') {
        const enVenta = (catalogoObjetos?.items ?? []).filter(item => item.purchasable && item.price > 0 && item.category === tiendaTab);
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Tienda">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">TIENDA NEXUS</p>
                    <p className="nexus-small-text nes-text is-warning">
                        CREDITOS DISPONIBLES: {creditos} ENERGIA
                    </p>
                    {!zonaActual?.servicios && (
                        <p className="nexus-small-text nes-text is-error">
                            La tienda y la curacion solo atienden en localidades principales (Santuario, Pueblo medieval, Pueblo Inicial...).
                        </p>
                    )}

                    <div className="nexus-tabs is-wrap">
                        {categorias.filter(c => SHOP_CATEGORIES.includes(c.id)).map(c => (
                            <button key={c.id} type="button" className={`nes-btn ${tiendaTab === c.id ? 'is-primary' : ''}`} onClick={() => setTiendaTab(c.id)}>
                                {c.short.toUpperCase()}
                            </button>
                        ))}
                    </div>

                    <div>
                        {!catalogoObjetos && <p className="nexus-small-text nes-text is-disabled">Cargando catalogo...</p>}
                        {enVenta.map(item => {
                            const cantidad = inventario[item.code] || 0;
                            const sinFondos = creditos < item.price;
                            const lleno = cantidad >= item.stackMax;
                            const bloqueado = sinFondos || lleno || juegoPausado || !zonaActual?.servicios;
                            return (
                                <div key={item.code} className="nexus-item-row">
                                    <ItemIcon item={item} />
                                    <div style={{ flex: 1 }}>
                                        <div>{item.name} (x{cantidad})</div>
                                        <div className="nes-text is-disabled">{efectoTexto(item) || item.description}</div>
                                    </div>
                                    <button
                                        type="button"
                                        className={`nes-btn ${bloqueado ? 'is-disabled' : 'is-primary'}`}
                                        disabled={bloqueado}
                                        onClick={() => onComprarItem(item)}
                                    >
                                        {item.price} ENERGIA
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
                        <button type="button" className={`nes-btn ${zonaActual?.servicios && !juegoPausado ? 'is-warning' : 'is-disabled'}`}
                            disabled={!zonaActual?.servicios || juegoPausado} onClick={onCurarEquipo}>
                            {zonaActual?.id === 'santuario' ? 'MANANTIAL: CURAR (GRATIS)' : 'CURAR EQUIPO (10 ENERGIA C/U)'}
                        </button>
                        <button type="button" className="nes-btn" onClick={onVolverMenu}>
                            VOLVER
                        </button>
                        <button type="button" className="nes-btn is-success" onClick={onContinuar}>
                            CONTINUAR
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (subVista === 'inventario') {
        const visibles = objetos.filter(item => (item.category || (item.type === 'capture' ? 'capsule' : item.type)) === invTab);
        const efectos = Object.entries(jugador?.activeEffects ?? {});
        const destinoRevivir = objetoDestino?.effect?.type === 'revive';
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Inventario">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">INVENTARIO</p>
                    <p className="nexus-small-text nes-text is-warning">OBJETOS DISPONIBLES</p>

                    <div className="nexus-tabs is-wrap">
                        {categorias.map(c => (
                            <button key={c.id} type="button" className={`nes-btn ${invTab === c.id ? 'is-primary' : ''}`} onClick={() => { setInvTab(c.id); setObjetoDestino(null); }}>
                                {c.short.toUpperCase()}
                            </button>
                        ))}
                    </div>

                    {objetoDestino && (
                        <div className="nexus-exit-stats">
                            <p className="nexus-small-text nes-text is-warning">USAR {objetoDestino.name.toUpperCase()} EN:</p>
                            {!destinoRevivir && (
                                <div className="nexus-item-row">
                                    <span>{(jugador?.name ?? 'JUGADOR').toUpperCase()} - HP {hp}/{maxHp}</span>
                                    <button type="button" className="nes-btn is-success" disabled={juegoPausado}
                                        onClick={() => { onUsarItem(objetoDestino.code, null); setObjetoDestino(null); }}>ELEGIR</button>
                                </div>
                            )}
                            {equipo.filter(c => (destinoRevivir ? c.health <= 0 : c.health > 0)).map(c => (
                                <div key={c.id} className="nexus-item-row">
                                    <span>{c.name} - HP {c.health}/{c.maxHealth}</span>
                                    <button type="button" className="nes-btn is-success" disabled={juegoPausado}
                                        onClick={() => { onUsarItem(objetoDestino.code, c.id); setObjetoDestino(null); }}>ELEGIR</button>
                                </div>
                            ))}
                            {destinoRevivir && equipo.every(c => c.health > 0) && (
                                <p className="nexus-small-text nes-text is-disabled">Ninguna criatura del equipo esta debilitada.</p>
                            )}
                            <button type="button" className="nes-btn" onClick={() => setObjetoDestino(null)}>CANCELAR</button>
                        </div>
                    )}

                    <div className="nexus-inventory-grid">
                        {visibles.length === 0 && (
                            <p className="nexus-small-text nes-text is-disabled">No tienes objetos de esta categoria.</p>
                        )}
                        {visibles.map(item => {
                            const cantidad = item.quantity;
                            const esCapsula = item.type === 'capture';
                            const puedeUsar = cantidad > 0 && item.usable !== false && Boolean(item.effect) && !juegoPausado && !esCapsula;
                            const necesitaDestino = ['heal', 'regen', 'revive'].includes(item.effect?.type);
                            return (
                                <div key={item.code} className="nexus-inventory-card">
                                    <div className="nexus-inventory-icon"><ItemIcon item={item} /></div>
                                    <div className="nexus-inventory-info">
                                        <strong>{item.name}</strong>
                                        <span>{item.description}</span>
                                        {efectoTexto(item) && <span className="nes-text is-primary">{efectoTexto(item)}</span>}
                                        {item.price > 0 && <span className="nes-text is-warning">COSTO: {item.price} ENERGIA</span>}
                                    </div>
                                    <div className="nexus-inventory-count">x{cantidad} / {item.stackMax}</div>
                                    <div className="nexus-row-actions">
                                        {item.usable !== false && item.effect && (
                                            <button
                                                type="button"
                                                className={`nes-btn ${puedeUsar ? 'is-success' : 'is-disabled'}`}
                                                disabled={!puedeUsar}
                                                title={esCapsula ? 'Las capsulas se lanzan desde la accion OBJETO del combate' : undefined}
                                                onClick={() => {
                                                    if (necesitaDestino) setObjetoDestino(item);
                                                    else onUsarItem(item.code, null);
                                                }}
                                            >
                                                {esCapsula ? 'EN COMBATE' : 'USAR'}
                                            </button>
                                        )}
                                        {item.droppable !== false && (
                                            <button type="button" className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-error'}`} disabled={juegoPausado}
                                                onClick={() => onTirarItem(item.code)}>
                                                TIRAR
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    {efectos.length > 0 && (
                        <div className="nexus-inventory-note nes-text is-primary">
                            EFECTOS ACTIVOS: {efectos.map(([stat, e]) => `${stat} x${e.multiplier} (${Math.max(0, Math.round((e.until - Date.now()) / 1000))} s)`).join(' · ')}
                        </div>
                    )}
                    <div className="nexus-inventory-note">Los objetos se consumen al usarlos. Las capsulas se lanzan con la accion OBJETO del combate (enemigo debilitado).</div>
                    <div className="nexus-modal-actions">
                        <button type="button" className="nes-btn" onClick={onVolverMenu}>VOLVER</button>
                        <button type="button" className="nes-btn is-success" onClick={onContinuar}>CONTINUAR</button>
                    </div>
                </div>
            </div>
        );
    }

    if (subVista === 'panel') {
        const abiertos = historia?.worlds ?? [];
        const spring = Boolean(historia?.springRestored);
        const enSantuario = zonaActual?.id === 'santuario';
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Panel de aventura">
                <div className="nes-container is-dark with-title nexus-modal-panel" style={{ maxHeight: '94vh', overflowY: 'auto' }}>
                    <p className="title">PANEL DE AVENTURA</p>
                    <div>
                        <div className="nexus-stat-row">
                            <span>JUGADOR: {jugador?.name ?? 'Player1'} (NV {nivel})</span>
                            <span className="nes-text is-primary" data-testid="panel-energy">{creditos} ENERGIA</span>
                        </div>
                        <div className="nexus-stat-row">
                            <span>ZONA: {zonaActual?.nombre}</span>
                            <span>HP {hp}/{maxHp}</span>
                        </div>
                        <progress className={`nes-progress ${hp > maxHp * 0.4 ? 'is-success' : 'is-error'}`} value={hp} max={maxHp} style={{ height: '16px' }}></progress>
                        <div className="nexus-small-text" style={{ marginTop: '6px' }}>
                            POCIONES: {inventario.potion || 0} | EQUIPO: {equipo.length}/6
                        </div>

                        {historia && (
                            <div className="nexus-small-text" style={{ marginTop: '8px' }}>
                                <div className="nexus-stat-row">
                                    <span>MANANTIAL</span>
                                    <span className={spring ? 'nes-text is-success' : 'nes-text is-error'}>{spring ? 'RESTAURADO' : 'AGONIZANDO'}</span>
                                </div>
                                <p className="nes-text is-warning" style={{ margin: '8px 0 2px' }}>MUNDOS</p>
                                {abiertos.map(w => (
                                    <div key={w.id} className="nexus-stat-row" data-testid={`world-${w.id}`}>
                                        <span>{w.id === zonaActual?.id ? '> ' : ''}{w.name}{w.boss ? ` · JEFE: ${w.boss.name} ${w.boss.defeated ? '(DERROTADO)' : '(VIVO)'}` : ''}</span>
                                        <span className={w.unlocked ? 'nes-text is-success' : 'nes-text is-error'}>
                                            {w.unlocked ? 'ABIERTO' : `SELLADO · ${w.energyCost} ENERGIA`}
                                        </span>
                                    </div>
                                ))}
                                <p className="nes-text is-warning" style={{ margin: '8px 0 2px' }}>
                                    LLAVES DEL SANTUARIO {historia.collected}/{historia.total} · FALTAN {historia.remaining}
                                </p>
                                {historia.keys.map(k => (
                                    <div key={k.itemCode} className="nexus-stat-row">
                                        <span>{k.obtained ? '◆' : '◇'} {k.name} ({k.bossName})</span>
                                        <span className={k.obtained ? 'nes-text is-success' : 'nes-text is-disabled'}>{k.obtained ? 'OBTENIDA' : 'PENDIENTE'}</span>
                                    </div>
                                ))}
                                <div className="nexus-stat-row">
                                    <span>PUERTA FINAL / {historia.finalBoss?.name?.toUpperCase()}</span>
                                    <span className={spring ? 'nes-text is-success' : historia.doorOpen ? 'nes-text is-warning' : 'nes-text is-disabled'}>
                                        {spring ? 'DERROTADO' : historia.doorOpen ? 'ABIERTA' : 'SELLADA'}
                                    </span>
                                </div>
                                <div style={{ marginTop: '6px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    {!spring && (
                                        <button type="button" data-testid="final-door"
                                            className={`nes-btn ${juegoPausado || !historia.doorOpen || !enSantuario ? 'is-disabled' : 'is-error'}`}
                                            disabled={juegoPausado || !historia.doorOpen || !enSantuario}
                                            title={enSantuario ? '' : 'La puerta esta en el Santuario'}
                                            onClick={onPuertaFinal}>
                                            {historia.doorOpen ? 'ABRIR PUERTA: JEFE FINAL' : 'PUERTA SELLADA (FALTAN LLAVES)'}
                                        </button>
                                    )}
                                    <button type="button" data-testid="spring-heal"
                                        className={`nes-btn ${juegoPausado || !enSantuario ? 'is-disabled' : 'is-success'}`}
                                        disabled={juegoPausado || !enSantuario}
                                        title={enSantuario ? 'Debes estar junto al manantial' : 'El manantial esta en el Santuario'}
                                        onClick={onCurarEquipo}>CURAR EN EL MANANTIAL (GRATIS)</button>
                                    <button type="button" className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-primary'}`} disabled={juegoPausado} onClick={onExplorar} data-testid="explore">EXPLORAR</button>
                                </div>
                            </div>
                        )}

                        <div className="nexus-log-box" ref={logRef} style={{ marginTop: '8px' }}>
                            {registro.map((linea, idx) => (
                                <div key={idx} className="nexus-log-entry">&gt; {linea}</div>
                            ))}
                        </div>
                    </div>

                    <div className="nexus-modal-actions">
                        <button type="button" className="nes-btn" onClick={onVolverMenu}>VOLVER</button>
                        <button type="button" className="nes-btn is-success" onClick={onContinuar}>CONTINUAR</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="nexus-pause-overlay" role="dialog" aria-modal="true" aria-label="Menu de pausa">
            <div className="nes-container is-dark with-title nexus-pokemon-menu">
                <p className="title">MENU</p>
                <p className="nexus-small-text nes-text is-warning">
                    NV {nivel} | HP {hp}/{maxHp} | {creditos} ENERGIA
                </p>

                <div className="nexus-menu-list">
                    <button
                        type="button"
                        className="nes-btn is-primary nexus-menu-btn"
                        onClick={onOpenDex}
                    >
                        <span>&gt; DEX / CAJA PC</span>
                        <span>[PC]</span>
                    </button>

                    <button
                        type="button"
                        className="nes-btn is-success nexus-menu-btn"
                        onClick={onOpenInventario}
                    >
                        <span>&gt; INVENTARIO</span>
                        <span>[BAG]</span>
                    </button>

                    <button
                        type="button"
                        className="nes-btn is-primary nexus-menu-btn"
                        onClick={onOpenTienda}
                    >
                        <span>&gt; TIENDA</span>
                        <span>[SHOP]</span>
                    </button>

                    <button
                        type="button"
                        className="nes-btn is-warning nexus-menu-btn"
                        onClick={onOpenPanelPrincipal}
                    >
                        <span>&gt; PANEL AVENTURA</span>
                        <span>[VER]</span>
                    </button>

                    <button
                        type="button"
                        className="nes-btn is-success nexus-menu-btn"
                        onClick={onContinuar}
                    >
                        <span>&gt; CONTINUAR</span>
                        <span>[ESC]</span>
                    </button>

                    <button
                        type="button"
                        className="nes-btn is-error nexus-menu-btn"
                        onClick={onSalir}
                    >
                        <span>&gt; SALIR</span>
                        <span>[EXIT]</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
