import React, { useEffect, useState } from 'react';

// Miniatura animada de una criatura de Nexus_Creatures a partir de su descriptor
// de animación (public/assets/creatures/animations/<code>.json) y su spritesheet.
const cache = new Map();

function loadAnimation(code) {
    if (!cache.has(code)) {
        const url = `/assets/creatures/animations/${code}.json`;
        cache.set(code, fetch(url)
            .then(response => {
                if (!response.ok) throw new Error(`No se pudo cargar ${url}`);
                return response.json();
            })
            .then(data => ({ ...data, sheetUrl: new URL(data.sheet, new URL(url, window.location.href)).pathname }))
            .catch(error => { cache.delete(code); throw error; }));
    }
    return cache.get(code);
}

export default function CreatureSprite({ code, animation = 'idle', size = 48, title }) {
    const [anim, setAnim] = useState(null);
    const [frame, setFrame] = useState(0);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let alive = true;
        setFailed(false);
        if (!code) return undefined;
        loadAnimation(code)
            .then(data => { if (alive) setAnim(data); })
            .catch(() => { if (alive) setFailed(true); });
        return () => { alive = false; };
    }, [code]);

    useEffect(() => {
        if (!anim) return undefined;
        const def = anim.animations[animation] || anim.animations.idle;
        const timer = setInterval(() => setFrame(f => (f + 1) % def.frames.length), 1000 / def.fps);
        return () => clearInterval(timer);
    }, [anim, animation]);

    if (!code || failed) return null;
    if (!anim) return <span className="nexus-creature-sprite" style={{ width: size, height: size }} />;

    const def = anim.animations[animation] || anim.animations.idle;
    const row = def.row ?? anim.directions.down;
    const col = def.frames[frame % def.frames.length];
    const scale = Math.max(1, Math.floor(size / Math.max(anim.frameWidth, anim.frameHeight)));
    return (
        <span
            className="nexus-creature-sprite"
            role="img"
            aria-label={title || code}
            title={title}
            style={{
                width: anim.frameWidth * scale,
                height: anim.frameHeight * scale,
                backgroundImage: `url(${anim.sheetUrl})`,
                backgroundSize: `${anim.frameWidth * 4 * scale}px ${anim.frameHeight * 5 * scale}px`,
                backgroundPosition: `-${col * anim.frameWidth * scale}px -${row * anim.frameHeight * scale}px`
            }}
        />
    );
}
