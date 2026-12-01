import React, { useState, useEffect, useRef } from 'react';
import dexImage from '../assets/dex_image.jpg';
import storeImage from '../assets/store_image.jpg';

const DEX_CATALOG = [
    { id: '001', nombre: 'Voltrix', tipo: 'Rayo', estado: 'Visto' },
    { id: '004', nombre: 'Pyrokit', tipo: 'Fuego', estado: 'Visto' },
    { id: '007', nombre: 'Aquafin', tipo: 'Agua', estado: 'Capturado' },
    { id: '010', nombre: 'Terrapod', tipo: 'Tierra', estado: 'No visto' },
];

const TIENDA_CATALOGO = [
    { id: 'pocion', nombre: 'Pocion', precio: 50, descripcion: 'Restaura 30 HP' },
    { id: 'super-pocion', nombre: 'Super Pocion', precio: 120, descripcion: 'Restaura 70 HP' },
    { id: 'nexus-ball', nombre: 'Nexus Ball', precio: 80, descripcion: 'Captura criaturas' },
    { id: 'antidoto', nombre: 'Antidoto', precio: 40, descripcion: 'Cura estados alterados' },
];

const INVENTARIO_CATALOGO = [
    { id: 'pocion', nombre: 'Pocion', descripcion: 'Restaura 30 HP', icono: '✚' },
    { id: 'super-pocion', nombre: 'Super Pocion', descripcion: 'Restaura 70 HP', icono: '✚✚' },
    { id: 'nexus-ball', nombre: 'Nexus Ball', descripcion: 'Captura criaturas durante un combate', icono: '◈' },
    { id: 'antidoto', nombre: 'Antidoto', descripcion: 'Elimina estados alterados', icono: '✚' },
];

export default function PokemonMenuOverlay({
    menuAbierto,
    subVista,
    hp,
    nivel,
    creditos,
    zonaActual,
    enCombate,
    enemigoActual,
    equipo,
    inventario,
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
    onExplorar,
    onCombate,
    onCapturar,
    onUsarItem,
}) {
    const [dexTab, setDexTab] = useState('dex');
    const logRef = useRef(null);

    useEffect(() => {
        if (logRef.current) {
            logRef.current.scrollTop = 0;
        }
    }, [registro]);

    if (!menuAbierto && !subVista) {
        return null;
    }

    if (subVista === 'dex') {
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Dex y Caja PC">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">DEX / CAJA PC</p>
                    <img src={dexImage} alt="Dex" className="nexus-panel-image" />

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
                            CAJA PC ({equipo.length})
                        </button>
                    </div>

                    {dexTab === 'dex' ? (
                        <div>
                            {DEX_CATALOG.map(entry => (
                                <div key={entry.id} className="nexus-item-row">
                                    <span>#{entry.id} {entry.nombre} ({entry.tipo})</span>
                                    <span className="nes-text is-warning">[{entry.estado}]</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div>
                            {equipo.length === 0 ? (
                                <p className="nexus-small-text nes-text is-disabled">
                                    No hay criaturas en la Caja PC todavia.
                                </p>
                            ) : (
                                equipo.map((criatura, index) => (
                                    <div key={`${criatura.nombre}-${index}`} className="nexus-item-row">
                                        <span>{criatura.nombre} - NV {criatura.nivel}</span>
                                        <span className="nes-text is-success">HP {criatura.hp}/{criatura.maxHp}</span>
                                    </div>
                                ))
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
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Tienda">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">TIENDA NEXUS</p>
                    <img src={storeImage} alt="Store" className="nexus-panel-image" />
                    <p className="nexus-small-text nes-text is-warning">
                        CREDITOS DISPONIBLES: {creditos} CR
                    </p>

                    <div>
                        {TIENDA_CATALOGO.map(item => {
                            const cantidad = inventario[item.id] || 0;
                            const sinFondos = creditos < item.precio;
                            return (
                                <div key={item.id} className="nexus-item-row">
                                    <div>
                                        <div>{item.nombre} (x{cantidad})</div>
                                        <div className="nes-text is-disabled">{item.descripcion}</div>
                                    </div>
                                    <button
                                        type="button"
                                        className={`nes-btn ${sinFondos ? 'is-disabled' : 'is-primary'}`}
                                        disabled={sinFondos}
                                        onClick={() => onComprarItem(item)}
                                    >
                                        {item.precio} CR
                                    </button>
                                </div>
                            );
                        })}
                    </div>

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

    if (subVista === 'inventario') {
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Inventario">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">INVENTARIO</p>
                    <p className="nexus-small-text nes-text is-warning">OBJETOS DISPONIBLES</p>
                    <div className="nexus-inventory-grid">
                        {INVENTARIO_CATALOGO.map(item => {
                            const cantidad = inventario[item.id] || 0;
                            const puedeUsar = cantidad > 0 && (item.id === 'pocion' || item.id === 'super-pocion' || item.id === 'antidoto' || item.id === 'nexus-ball');
                            return (
                                <div key={item.id} className="nexus-inventory-card">
                                    <div className="nexus-inventory-icon">{item.icono}</div>
                                    <div className="nexus-inventory-info">
                                        <strong>{item.nombre}</strong>
                                        <span>{item.descripcion}</span>
                                    </div>
                                    <div className="nexus-inventory-count">x{cantidad}</div>
                                    <button
                                        type="button"
                                        className={`nes-btn ${puedeUsar ? 'is-success' : 'is-disabled'}`}
                                        disabled={!puedeUsar}
                                        onClick={() => onUsarItem(item.id)}
                                    >
                                        USAR
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                    <div className="nexus-inventory-note">Los objetos se consumen al usarlos.</div>
                    <div className="nexus-modal-actions">
                        <button type="button" className="nes-btn" onClick={onVolverMenu}>VOLVER</button>
                        <button type="button" className="nes-btn is-success" onClick={onContinuar}>CONTINUAR</button>
                    </div>
                </div>
            </div>
        );
    }

    if (subVista === 'panel') {
        const zonaInfo = { nombre: 'Bosque Inicial' };
        return (
            <div className="nexus-pause-overlay is-centered" role="dialog" aria-modal="true" aria-label="Panel de aventura">
                <div className="nes-container is-dark with-title nexus-modal-panel">
                    <p className="title">PANEL DE AVENTURA</p>
                    {
                        <div>
                            <div className="nexus-stat-row">
                                <span>JUGADOR: Player1 (NV {nivel})</span>
                                <span>{creditos} CR</span>
                            </div>
                            <div className="nexus-stat-row">
                                <span>ZONA: {zonaInfo.nombre}</span>
                                <span>HP {hp}/100</span>
                            </div>
                            <progress
                                className={`nes-progress ${hp > 40 ? 'is-success' : 'is-error'}`}
                                value={hp}
                                max="100"
                                style={{ height: '16px' }}
                            ></progress>

                            <div className="nexus-small-text" style={{ marginTop: '8px' }}>
                                <div>POCIONES: {inventario.pocion || 0} | NEXUS BALLS: {inventario['nexus-ball'] || 0}</div>
                                <div className={enCombate ? 'nes-text is-error' : 'nes-text is-success'}>
                                    ESTADO: {enCombate ? `COMBATE (${enemigoActual?.nombre})` : 'PAUSADO EN MENU'}
                                </div>
                            </div>

                            <div className="nexus-actions-grid">
                                <button
                                    type="button"
                                    className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-primary'}`}
                                    disabled={juegoPausado}
                                    onClick={onExplorar}
                                >
                                    EXPLORAR
                                </button>
                                <button
                                    type="button"
                                    className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-error'}`}
                                    disabled={juegoPausado}
                                    onClick={onCombate}
                                >
                                    COMBATE
                                </button>
                                <button
                                    type="button"
                                    className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-warning'}`}
                                    disabled={juegoPausado}
                                    onClick={onCapturar}
                                >
                                    CAPTURAR
                                </button>
                                <button
                                    type="button"
                                    className={`nes-btn ${juegoPausado ? 'is-disabled' : 'is-success'}`}
                                    disabled={juegoPausado}
                                    onClick={() => onUsarItem('pocion')}
                                >
                                    USAR ITEM
                                </button>
                            </div>

                            <div className="nexus-log-box" ref={logRef}>
                                {registro.map((linea, idx) => (
                                    <div key={idx} className="nexus-log-entry">
                                        &gt; {linea}
                                    </div>
                                ))}
                            </div>
                        </div>
                    }

                    <div className="nexus-modal-actions">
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

    return (
        <div className="nexus-pause-overlay" role="dialog" aria-modal="true" aria-label="Menu de pausa">
            <div className="nes-container is-dark with-title nexus-pokemon-menu">
                <p className="title">MENU</p>
                <p className="nexus-small-text nes-text is-warning">
                    NV {nivel} | HP {hp}/100 | {creditos} CR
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
