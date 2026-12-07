import React, { useState } from 'react';
import { api, session } from '../api/client';
import { getCharacter } from '../gameEngine/characters.js';

// Inicio de sesión y registro contra /api/auth, con los estilos de la pantalla de título de Nexus.
// Avatares jugables: los de gameEngine/characters.js (el backend valida la misma lista).
const SKINS = ['hero0', 'hero1', 'hero2', 'hero3'];
const STARTERS = [
    { name: 'Lumino', code: 'lumino', note: 'Luz' },
    { name: 'Bramblet', code: 'bramblet', note: 'Planta' },
    { name: 'Cindercub', code: 'cindercub', note: 'Fuego' },
    { name: 'Aquaff', code: 'aquaff', note: 'Agua' }
];

// Miniatura del avatar: primer fotograma (de frente) del sprite generado por el motor.
function AvatarPreview({ skin, size = 3 }) {
    const ref = React.useRef(null);
    React.useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(getCharacter(skin), 0, 0, 16, 24, 0, 0, 16 * size, 24 * size);
    }, [skin, size]);
    return <canvas ref={ref} width={16 * size} height={24 * size} aria-label={`Avatar ${skin}`} style={{ imageRendering: 'pixelated' }} />;
}

export default function LoginScreen({ onAuthenticated, notice }) {
    const [tab, setTab] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [skin, setSkin] = useState('hero0');
    const [starter, setStarter] = useState('Lumino');
    const [error, setError] = useState(null);
    const [cargando, setCargando] = useState(false);

    const submit = async event => {
        event.preventDefault();
        setError(null);
        setCargando(true);
        try {
            const data = tab === 'login'
                ? await api.login({ email, password })
                : await api.register({ email, password, name, skin, starter });
            session.set(data.token);
            onAuthenticated();
        } catch (err) {
            setError(err.message);
        } finally {
            setCargando(false);
        }
    };

    return (
        <div className="nexus-title-screen-wrap">
            <div className="nes-container is-dark with-title nexus-title-screen">
                <p className="title">NEXUS 8-BIT</p>

                <div className="nexus-tabs" style={{ justifyContent: 'center' }}>
                    <button type="button" className={`nes-btn ${tab === 'login' ? 'is-primary' : ''}`} onClick={() => { setTab('login'); setError(null); }}>
                        INICIAR SESION
                    </button>
                    <button type="button" className={`nes-btn ${tab === 'register' ? 'is-primary' : ''}`} onClick={() => { setTab('register'); setError(null); }}>
                        NUEVA PARTIDA
                    </button>
                </div>

                {notice && <p className="nexus-small-text nes-text is-warning">{notice}</p>}

                <form className="nexus-login-form nexus-exit-stats" onSubmit={submit}>
                    <div className="nes-field">
                        <label htmlFor="nexus-email">CORREO</label>
                        <input id="nexus-email" type="email" className="nes-input is-dark" value={email} autoComplete="email"
                            onChange={e => setEmail(e.target.value)} required />
                    </div>
                    <div className="nes-field">
                        <label htmlFor="nexus-password">CONTRASENA</label>
                        <input id="nexus-password" type="password" className="nes-input is-dark" value={password} minLength={tab === 'register' ? 8 : undefined}
                            autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                            onChange={e => setPassword(e.target.value)} required />
                    </div>
                    {tab === 'register' && (
                        <>
                            <div className="nes-field">
                                <label htmlFor="nexus-name">NOMBRE DEL JUGADOR</label>
                                <input id="nexus-name" className="nes-input is-dark" value={name} minLength={3} maxLength={40}
                                    onChange={e => setName(e.target.value)} required />
                            </div>
                            <div className="nes-field">
                                <label>ELIGE TU AVATAR</label>
                                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    {SKINS.map(s => (
                                        <button key={s} type="button" data-testid={`avatar-${s}`} aria-pressed={skin === s}
                                            className={`nes-btn ${skin === s ? 'is-primary' : ''}`} style={{ padding: '6px 10px' }} onClick={() => setSkin(s)}>
                                            <AvatarPreview skin={s} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="nes-field">
                                <label>TU PRIMERA CRIATURA</label>
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    {STARTERS.map(s => (
                                        <button key={s.name} type="button" data-testid={`starter-${s.code}`} aria-pressed={starter === s.name}
                                            className={`nes-btn ${starter === s.name ? 'is-success' : ''}`} style={{ padding: '4px 8px', fontSize: '10px' }} onClick={() => setStarter(s.name)}>
                                            {s.name.toUpperCase()}<br /><small>{s.note}</small>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {error && <p className="nexus-small-text nes-text is-error" role="alert">{error}</p>}

                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
                        <button type="submit" className={`nes-btn ${cargando ? 'is-disabled' : 'is-success'}`} disabled={cargando}>
                            {cargando ? 'CONECTANDO...' : (tab === 'login' ? 'ENTRAR' : 'CREAR PERSONAJE')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
