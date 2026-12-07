// Dibuja todas las capas de tiles de un mapa Tiled UNA vez en un canvas offscreen.
// Stage solo copia la porción visible en cada frame, así que el coste por frame
// no depende del número de capas ni de tiles.
const GID_MASK = 0x1FFFFFFF;

const findTileset = (tilesets, gid) => {
    for (let i = tilesets.length - 1; i >= 0; i--) {
        if (gid >= tilesets[i].firstgid) return tilesets[i];
    }
    return null;
};

export function bakeTileLayers(map) {
    const { width, height, tileWidth, scale, layers, tilesets } = map;
    const size = tileWidth * scale;
    const canvas = document.createElement("canvas");
    canvas.width = width * size;
    canvas.height = height * size;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (const layer of layers) {
        if (!layer.visible) continue;
        ctx.globalAlpha = layer.opacity;
        for (let i = 0; i < layer.data.length; i++) {
            const raw = layer.data[i];
            if (!raw) continue;
            const gid = raw & GID_MASK;
            const ts = findTileset(tilesets, gid);
            if (!ts) continue;
            const id = gid - ts.firstgid;
            if (id >= ts.tilecount) continue;
            const sx = ts.margin + (id % ts.columns) * (ts.tw + ts.spacing);
            const sy = ts.margin + Math.floor(id / ts.columns) * (ts.th + ts.spacing);
            const dx = (i % width) * size + layer.offsetx * scale;
            const dy = Math.floor(i / width) * size + layer.offsety * scale;

            // Banderas de volteo de Tiled (bits 31, 30 y 29 del gid).
            const flipH = (raw >>> 31) & 1, flipV = (raw >>> 30) & 1, flipD = (raw >>> 29) & 1;
            if (!flipH && !flipV && !flipD) {
                ctx.drawImage(ts.image, sx, sy, ts.tw, ts.th, dx, dy, size, size);
                continue;
            }
            ctx.save();
            ctx.translate(dx + size / 2, dy + size / 2);
            // Tiled aplica primero la diagonal y luego H y V. En canvas la última
            // transformación declarada es la primera que afecta al dibujo, de ahí este orden.
            ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
            if (flipD) ctx.transform(0, 1, 1, 0, 0, 0); // diagonal = transponer ejes
            ctx.drawImage(ts.image, sx, sy, ts.tw, ts.th, -size / 2, -size / 2, size, size);
            ctx.restore();
        }
    }
    ctx.globalAlpha = 1;
    return canvas;
}
