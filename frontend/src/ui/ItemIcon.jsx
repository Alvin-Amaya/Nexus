import React from 'react';

// Icono de objeto: los de Nexus_Inventory son PNG (public/assets/items); los objetos
// heredados sin imagen conservan los glifos originales de la GUI de Nexus-ui.
const GLYPHS = { healing: '✚', capture: '◈', misc: '◆' };

export default function ItemIcon({ item, size = 24 }) {
    if (item?.icon) {
        return <img className="nexus-item-img" src={item.icon} alt={item.name} width={size} height={size} />;
    }
    const glyph = item?.code === 'mega_potion' ? '✚✚' : (GLYPHS[item?.type] || '◆');
    return <span>{glyph}</span>;
}
