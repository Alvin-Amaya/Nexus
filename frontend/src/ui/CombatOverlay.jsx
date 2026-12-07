import React, { useEffect, useMemo, useRef, useState } from 'react';
import CreatureSprite from './CreatureSprite';
import ItemIcon from './ItemIcon';
import { describeEffect } from '../inventory/describe';

// Menú de combate por turnos (estilo Final Fantasy clásico). Solo PRESENTA el estado que envía
// el backend y envía la acción elegida: orden de turno, daño, turnos enemigos, recompensas y fin
// del combate los decide el servidor (POST /battles, POST /battles/:id/actions).
//
// Flujo: 1) elegir al ALIADO que actúa  2) elegir la acción  3) elegir el OBJETIVO.
const MAGIA_COSTE = 10;
const STATUS_TEXT = { ok: 'EN FORMA', weak: 'DEBIL', dead: 'MUERTA', down: 'DERROTADO', captured: 'CAPTURADO' };
const STATUS_CLASS = { ok: 'is-success', weak: 'is-warning', dead: 'is-error', down: 'is-error', captured: 'is-primary' };
const RESULT = {
    won: ['VICTORIA', 'nes-text is-success'],
    lost: ['DERROTA', 'nes-text is-error'],
    escaped: ['HUISTE DEL COMBATE', 'nes-text is-warning']
};
const efectoTexto = item => describeEffect({ effect: item.effect, capture: item.captureProfile }).join(' · ');
const vivo = p => p.hp > 0 && p.status !== 'captured';

function Combatiente({ p, actual, seleccionable, marcado, onClick, lado }) {
    const clases = [
        'nexus-combatant',
        actual ? 'is-current' : '',
        seleccionable ? 'is-selectable' : '',
        marcado ? 'is-marked' : '',
        vivo(p) ? '' : 'is-out'
    ].filter(Boolean).join(' ');
    return (
        <button type="button" className={clases} onClick={onClick} disabled={!seleccionable && !marcado && false}
            data-testid={`combatant-${p.id}`} aria-label={`${p.name} nivel ${p.level}`}
            style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: '6px', padding: '6px', fontSize: '9px',
                background: actual ? '#2a3d2a' : '#1c1f26', color: '#fff', border: `2px solid ${actual ? '#f7d51d' : seleccionable ? '#7ddcff' : '#555'}`, opacity: vivo(p) ? 1 : 0.45, cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {p.code && <CreatureSprite code={p.code} animation={actual ? 'act' : 'idle'} size={lado === 'enemy' ? 48 : 32} title={p.name} />}
                <div style={{ flex: 1 }}>
                    <div>{actual ? '▶ ' : ''}{p.name.toUpperCase()} NV {p.level}{p.role === 'boss' || p.role === 'guardian' ? ' · JEFE' : ''}</div>
                    <progress className={`nes-progress ${p.hp > p.maxHp * 0.5 ? 'is-success' : p.hp > p.maxHp * 0.25 ? 'is-warning' : 'is-error'}`} value={p.hp} max={p.maxHp} style={{ height: '10px' }}></progress>
                    <div>HP {p.hp}/{p.maxHp}{p.side === 'ally' ? ` · MANA ${p.mana}/${p.maxMana}` : ''}</div>
                    <div className={`nes-text ${STATUS_CLASS[p.status] || ''}`}>{STATUS_TEXT[p.status] || p.status}{p.defending ? ' · DEFIENDE' : ''}</div>
                </div>
            </div>
        </button>
    );
}

export default function CombatOverlay({ batalla, resultado, objetos = [], energia, cargando, aviso, onAccion, onCerrar }) {
    const [actorId, setActorId] = useState(null);       // aliado elegido
    const [accion, setAccion] = useState(null);         // 'attack' | 'magic' | 'item'
    const [objeto, setObjeto] = useState(null);         // objeto elegido (acción 'item')
    const [mensaje, setMensaje] = useState(null);
    const logRef = useRef(null);

    const b = batalla || resultado;
    const activo = Boolean(batalla) && batalla.status === 'active';
    const turnoActual = b?.currentActorId ?? null;
    const idTurno = batalla?.id;

    useEffect(() => { setActorId(null); setAccion(null); setObjeto(null); setMensaje(null); }, [idTurno, turnoActual, b?.round]);
    useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [b?.log?.length]);

    const objetosCombate = useMemo(() => objetos.filter(o => o.quantity > 0 && o.usable !== false &&
        (o.type === 'capture' || ['heal', 'regen', 'buff'].includes(o.effect?.type ?? (o.type === 'healing' ? 'heal' : '')))), [objetos]);

    if (!b) return null;

    // ---------- Pantalla de resultado ----------
    if (!activo) {
        const [titulo, clase] = RESULT[b.status] || ['COMBATE TERMINADO', 'nes-text is-warning'];
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Resultado del combate">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">RESULTADO</p>
                    <p className={clase} data-testid="combat-result" style={{ fontSize: '14px' }}>{b.captured?.captured ? 'CAPTURA' : titulo}</p>
                    {b.energy > 0 && <p className="nes-text is-primary">+{b.energy} ENERGIA</p>}
                    {b.loot?.given?.length > 0 && <p className="nexus-small-text">BOTIN: {b.loot.given.map(g => `${g.quantity} x ${g.name}`).join(', ')}</p>}
                    {b.key && <p className="nes-text is-warning">LLAVE OBTENIDA: {b.key.name}</p>}
                    {b.bossDefeated && <p className="nes-text is-success">JEFE DERROTADO. No volvera a aparecer.</p>}
                    {b.springRestored && <p className="nes-text is-success">¡EL MANANTIAL HA SIDO RESTAURADO!</p>}
                    {b.levelUps?.map(l => <p key={l.creatureId} className="nexus-small-text nes-text is-success">{l.name} sube al nivel {l.level}</p>)}
                    {b.captured?.captured && <p className="nexus-small-text nes-text is-primary">{b.captured.message}</p>}
                    {b.defeat && <p className="nes-text is-error">{b.defeat.message}</p>}
                    <div className="nexus-log-box" style={{ maxHeight: '140px' }}>
                        {b.log.slice(-8).map((l, i) => <div key={i} className="nexus-log-entry">&gt; {l}</div>)}
                    </div>
                    <div className="nexus-modal-actions">
                        <button type="button" className="nes-btn is-success" onClick={onCerrar} data-testid="combat-close">CONTINUAR</button>
                    </div>
                </div>
            </div>
        );
    }

    // ---------- Combate activo ----------
    const aliados = b.allies, enemigos = b.enemies;
    const actor = actorId ? b.participants.find(p => p.id === actorId) : null;
    const quienToca = b.participants.find(p => p.id === turnoActual);
    const objetivoEnemigo = (accion === 'attack' || accion === 'magic' || (accion === 'item' && objeto && (objeto.type === 'capture')));
    const objetivoAliado = accion === 'item' && objeto && !objetivoEnemigo && ['heal', 'regen'].includes(objeto.effect?.type ?? 'heal');

    const enviar = payload => { if (!cargando) onAccion(payload); };

    const clickAliado = p => {
        if (!vivo(p)) { setMensaje(`${p.name} esta muerta y no puede actuar.`); return; }
        if (objetivoAliado) { enviar({ action: 'item', actorId, targetId: p.id, itemCode: objeto.code }); return; }
        if (p.id !== turnoActual) { setMensaje(`No es el turno de ${p.name}: actua ${quienToca?.name}.`); return; }
        setMensaje(null); setActorId(p.id); setAccion(null); setObjeto(null);
    };
    const clickEnemigo = e => {
        if (!objetivoEnemigo) return;
        if (!vivo(e)) { setMensaje(`${e.name} ya fue derrotado.`); return; }
        enviar({ action: accion, actorId, targetId: e.id, ...(accion === 'item' ? { itemCode: objeto.code } : {}) });
    };

    const elegirAccion = a => {
        setMensaje(null);
        if (a === 'defend') { enviar({ action: 'defend', actorId }); return; }
        if (a === 'flee') { enviar({ action: 'flee', actorId }); return; }
        setAccion(a); setObjeto(null);
    };
    const elegirObjeto = o => {
        setObjeto(o);
        if (o.type !== 'capture' && o.effect?.type === 'buff') enviar({ action: 'item', actorId, itemCode: o.code });
    };

    const manaActor = actor ? actor.mana : null;
    return (
        <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Combate" data-testid="combat-overlay">
            <div className="nes-container is-dark with-title nexus-modal-panel" style={{ width: 'min(96vw, 820px)', maxHeight: '96vh', overflowY: 'auto' }}>
                <p className="title">COMBATE · RONDA {b.round}</p>

                <div className="nexus-stat-row nexus-small-text">
                    <span data-testid="combat-turn">TURNO: <span className="nes-text is-warning">{quienToca ? quienToca.name.toUpperCase() : '-'}</span></span>
                    <span className="nes-text is-primary">◆ {energia} ENERGIA</span>
                </div>
                <div className="nexus-small-text" style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', margin: '6px 0' }} aria-label="Orden de turnos">
                    {b.order.map(id => {
                        const p = b.participants.find(x => x.id === id);
                        if (!p) return null;
                        return (
                            <span key={id} style={{ padding: '2px 4px', border: `1px solid ${id === turnoActual ? '#f7d51d' : '#555'}`, opacity: vivo(p) ? 1 : 0.4,
                                color: p.side === 'ally' ? '#7ddcff' : '#ff8a80', textDecoration: vivo(p) ? 'none' : 'line-through' }}>
                                {id === turnoActual ? '▶' : ''}{p.name}
                            </span>
                        );
                    })}
                </div>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 300px' }}>
                        <p className="nexus-small-text nes-text is-primary">TUS CRIATURAS {actorId ? '' : '(elige quien actua)'}</p>
                        {aliados.map(p => (
                            <Combatiente key={p.id} p={p} lado="ally" actual={p.id === turnoActual} marcado={p.id === actorId}
                                seleccionable={objetivoAliado ? vivo(p) : vivo(p)} onClick={() => clickAliado(p)} />
                        ))}
                    </div>
                    <div style={{ flex: '1 1 300px' }}>
                        <p className="nexus-small-text nes-text is-error">ENEMIGOS {objetivoEnemigo ? '(elige objetivo)' : ''}</p>
                        {enemigos.map(p => (
                            <Combatiente key={p.id} p={p} lado="enemy" actual={p.id === turnoActual}
                                seleccionable={objetivoEnemigo && vivo(p)} onClick={() => clickEnemigo(p)} />
                        ))}
                    </div>
                </div>

                <div className="nexus-exit-stats" style={{ marginTop: '8px' }}>
                    {!actor && <p className="nexus-small-text nes-text is-warning" data-testid="combat-hint">1) Elige a {quienToca?.name?.toUpperCase()} para que actue.</p>}
                    {actor && !accion && (
                        <>
                            <p className="nexus-small-text nes-text is-warning">2) ¿Que hara {actor.name.toUpperCase()}?</p>
                            <div className="nexus-actions-grid">
                                <button type="button" className="nes-btn is-error" disabled={cargando} onClick={() => elegirAccion('attack')} data-testid="act-attack">ATACAR</button>
                                <button type="button" className={`nes-btn ${manaActor < MAGIA_COSTE ? 'is-disabled' : 'is-primary'}`} disabled={cargando || manaActor < MAGIA_COSTE}
                                    title={`Magia: cuesta ${MAGIA_COSTE} de mana`} onClick={() => elegirAccion('magic')} data-testid="act-magic">MAGIA ({manaActor})</button>
                                <button type="button" className="nes-btn is-success" disabled={cargando} onClick={() => elegirAccion('item')} data-testid="act-item">OBJETO</button>
                                <button type="button" className="nes-btn is-primary" disabled={cargando} onClick={() => elegirAccion('defend')} data-testid="act-defend">DEFENDER</button>
                                <button type="button" className={`nes-btn ${b.canFlee ? 'is-warning' : 'is-disabled'}`} disabled={cargando || !b.canFlee}
                                    title={b.canFlee ? '' : 'No se puede huir de este combate'} onClick={() => elegirAccion('flee')} data-testid="act-flee">HUIR</button>
                            </div>
                        </>
                    )}
                    {actor && (accion === 'attack' || accion === 'magic') && (
                        <p className="nexus-small-text nes-text is-warning">3) Elige al enemigo objetivo.</p>
                    )}
                    {actor && accion === 'item' && !objeto && (
                        <div>
                            <p className="nexus-small-text nes-text is-warning">2) Elige el objeto.</p>
                            {objetosCombate.length === 0 && <p className="nexus-small-text nes-text is-disabled">No tienes objetos utilizables. Visita la Tienda.</p>}
                            {objetosCombate.map(o => (
                                <div key={o.code} className="nexus-item-row">
                                    <ItemIcon item={o} />
                                    <span style={{ flex: 1 }}>{o.name} (x{o.quantity}) · {o.type === 'capture' ? 'captura a un enemigo debilitado (50% de vida o menos)' : efectoTexto(o)}</span>
                                    <button type="button" className="nes-btn is-success" onClick={() => elegirObjeto(o)} data-testid={`item-${o.code}`}>ELEGIR</button>
                                </div>
                            ))}
                        </div>
                    )}
                    {actor && accion === 'item' && objeto && (
                        <p className="nexus-small-text nes-text is-warning">3) {objetivoEnemigo ? 'Elige al enemigo a capturar.' : 'Elige al aliado que recibira el objeto.'}</p>
                    )}
                    {(accion || objeto) && (
                        <button type="button" className="nes-btn" onClick={() => { setAccion(null); setObjeto(null); }}>ATRAS</button>
                    )}
                    {mensaje && <p className="nexus-small-text nes-text is-error" role="status">{mensaje}</p>}
                    {aviso && <p className="nexus-small-text nes-text is-error" role="alert" data-testid="combat-error">{aviso}</p>}
                </div>

                <div className="nexus-log-box" ref={logRef} style={{ maxHeight: '110px', overflowY: 'auto', marginTop: '8px' }} aria-live="polite">
                    {b.log.slice(-10).map((l, i) => <div key={i} className="nexus-log-entry">&gt; {l}</div>)}
                </div>
            </div>
        </div>
    );
}
