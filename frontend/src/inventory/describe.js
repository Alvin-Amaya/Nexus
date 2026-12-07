// Textos legibles con el efecto de cada objeto (copiado de Nexus_Inventory: items/describe.js).
import { statusLabel, BUFF_LABELS, TYPE_LABELS } from './labels.js';

export function describeEffect(def) {
    const e = def.effect, out = [];
    if (!e) return out;
    const list = s => (s === 'all' ? 'todos los estados' : s.map(statusLabel).join(', '));
    switch (e.type) {
        case 'heal': {
            const parts = [];
            if (e.percent >= 1) parts.push('Restaura toda la salud');
            else {
                if (e.flat) parts.push(`${e.flat} PS`);
                if (e.percent) parts.push(`${Math.round(e.percent * 100)} % de PS`);
                parts[0] = 'Restaura ' + parts[0];
            }
            out.push(parts.join(' + '));
            if (e.cure) out.push('Cura: ' + list(e.cure));
            break;
        }
        case 'cure': out.push('Cura: ' + list(e.statuses)); break;
        case 'regen': out.push(`Regenera ${e.perSecond} PS/s durante ${e.duration} s`); break;
        case 'revive': out.push(`Revive a una criatura con ${Math.round((e.percent ?? .5) * 100)} % de PS`); if (e.cure) out.push('Elimina estados'); break;
        case 'buff': out.push(`${BUFF_LABELS[e.stat] || e.stat} ×${e.multiplier} durante ${e.duration} s`); break;
        case 'event': out.push(e.message || 'Efecto especial'); break;
        case 'capture': {
            const c = def.capture;
            if (c.guaranteed) out.push('Captura garantizada');
            else out.push(`Multiplicador ×${c.multiplier}`);
            if (c.affinity) out.push(`Afinidad ×${c.affinity.multiplier}: ${c.affinity.types.map(t => TYPE_LABELS[t] || t).join(', ')}`);
            if (c.unaware) out.push(`×${c.unaware} si la criatura no te ha detectado`);
            if (c.healOnCapture) out.push('Cura por completo al capturar');
            break;
        }
    }
    return out;
}

// 0..1 para la barra de "Efectividad" de las cápsulas.
export function capsuleRating(def) {
    const c = def.capture; if (!c) return 0;
    if (c.guaranteed) return 1;
    const best = (c.multiplier || 1) * Math.max(c.affinity ? c.affinity.multiplier : 1, c.unaware || 1);
    return Math.min(1, best / 3);
}
