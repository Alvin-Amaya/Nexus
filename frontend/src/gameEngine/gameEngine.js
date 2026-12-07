import { getCharacter } from "./characters";
import { mapLoader } from "./loaders";
import { bakeTileLayers } from "./tileRenderer";

const GAME_CONF = {
    tileSize: 40,
    viewportWidth: 640,
    viewportHeight: 480,  
    spriteConfig: {
        frameWidth: 16,
        frameHeight: 24,
        frameCount: 3
    }
};

export class GameEngine {
    constructor(canvasId, state) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) throw new Error(`Canvas "${canvasId}" not found`);

        this.ctx = this.canvas.getContext('2d');
        if (!this.ctx) throw new Error(`Canvas "${canvasId}" does not support 2D rendering`);

        this.ctx.imageSmoothingEnabled = false;
        this.stages = new Map();
        this.input = new InputHandler();
        this.currentStage = null;
        this.isRunning = false;
        this.paused = false;
        this.animationFrameId = null;
        this.gameState = state;
        // Ganchos de integración con la GUI/API (onPlayerStep, ...). Opcionales.
        this.hooks = {};
    }

    setPaused(paused) {
        this.paused = Boolean(paused);
        if (this.paused) {
            this.input.keys.clear();
        }
    }

    addStage(name, stage) {
        this.stages.set(name, stage);
        stage.engine = this;
    }

    changeStage(name) {
        const stage = this.stages.get(name);
        if (!stage) throw new Error(`Stage ${name} not found`);

        stage.setViewport(this.canvas.width, this.canvas.height);
        stage.load(this.gameState, this.input);
        this.currentStage = stage;
    }

    resizeViewport(containerWidth, containerHeight) {
        if (!containerWidth || !containerHeight || !this.currentStage) return;
        const aspect = containerWidth / containerHeight;
        const baseHeight = Math.min(this.currentStage.height, 360);
        const viewportHeight = Math.max(200, baseHeight);
        const viewportWidth = Math.max(240, Math.round(viewportHeight * aspect));

        if (this.canvas.width !== viewportWidth || this.canvas.height !== viewportHeight) {
            this.canvas.width = viewportWidth;
            this.canvas.height = viewportHeight;
            this.ctx.imageSmoothingEnabled = false;
        }

        this.currentStage.setViewport(viewportWidth, viewportHeight);
        if (this.currentStage.player) {
            this.currentStage.camera.follow(this.currentStage.player);
        }
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        let lastTime = null;

        const loop = timestamp => {
            if (!this.isRunning) return;
            const dt = lastTime === null ? 0 : Math.min((timestamp - lastTime) / 1000, 0.1);
            lastTime = timestamp;

            if (this.currentStage) {
                if (!this.paused) {
                    this.currentStage.update(dt);
                }
                this.currentStage.render(this.ctx);
            }
            this.animationFrameId = window.requestAnimationFrame(loop);
        };

        this.animationFrameId = window.requestAnimationFrame(loop);
    }

    stop() {
        this.isRunning = false;
        if (this.animationFrameId !== null) {
            window.cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }
}

export class Camera {
    constructor(
        worldWidth,
        worldHeight,
        viewportWidth = GAME_CONF.viewportWidth,
        viewportHeight = GAME_CONF.viewportHeight
    ) {
        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
        this.setViewport(viewportWidth, viewportHeight);
        this.x = 0;
        this.y = 0;
    }

    setViewport(width, height) {
        if (!Number.isFinite(width) || width <= 0 ||
            !Number.isFinite(height) || height <= 0) {
            throw new Error('Camera viewport dimensions must be positive numbers');
        }

        this.viewportWidth = width;
        this.viewportHeight = height;
    }

    follow(target) {
        const targetCenterX = target.x + (target.tileSize ?? 0) / 2;
        const targetCenterY = target.y + (target.tileSize ?? 0) / 2;

        if (this.worldWidth <= this.viewportWidth) {
            this.x = -(this.viewportWidth - this.worldWidth) / 2;
        } else {
            const maxX = this.worldWidth - this.viewportWidth;
            this.x = Math.min(Math.max(0, targetCenterX - this.viewportWidth / 2), maxX);
        }

        if (this.worldHeight <= this.viewportHeight) {
            this.y = -(this.viewportHeight - this.worldHeight) / 2;
        } else {
            const maxY = this.worldHeight - this.viewportHeight;
            this.y = Math.min(Math.max(0, targetCenterY - this.viewportHeight / 2), maxY);
        }
    }
}

export class Stage {
    constructor(mapData) {
        this.mapMatrix = mapData.mapMatrix;
        this.background = mapData.background;
        this.mapElements = mapData.elements || [];
        // Mapas Tiled (Nexus-master Mapas): tiles de 32 px y capas pre-dibujadas en un
        // canvas offscreen. Los mapas heredados mantienen el tamaño de tile original.
        this.tiled = mapData.tiled || null;
        this.tileSize = this.tiled ? this.tiled.tileSize : GAME_CONF.tileSize;
        this.bakedLayers = this.tiled ? bakeTileLayers(this.tiled) : null;
        this.width = this.mapMatrix[0].length * this.tileSize;
        this.height = this.mapMatrix.length * this.tileSize;
        this.mapData = { pixelWidth: this.width, pixelHeight: this.height };
        this.mapId = mapData.id ?? mapData.name ?? null;
        this.portals = mapData.portals || [];
        this.spring = mapData.spring || null;
        this.camera = new Camera(this.width, this.height);
        this.engine = null;
        this.entities = [];
        this.player = null;
        this.playerStart = mapData.playerStart || { tileX: 0, tileY: 0 };
    }

    setViewport(width, height) {
        this.camera.setViewport(width, height);
    }

    load(gameState, input) {
        if (!gameState?.player) throw new Error('Game state must include a player');
        // La posición guardada en el backend tiene prioridad sobre el inicio del mapa.
        const saved = gameState.player.position;
        const useSaved = saved && Number.isInteger(saved.tileX) && Number.isInteger(saved.tileY) &&
            !this.isSolid(saved.tileX, saved.tileY);
        const { tileX, tileY } = useSaved ? saved : this.playerStart;
        if (!Number.isInteger(tileX) || !Number.isInteger(tileY) || this.isSolid(tileX, tileY)) {
            throw new Error('Player must start on a walkable map tile');
        }

        const playerData = {
            ...gameState.player,
            x: tileX,
            y: tileY,
            tileSize: this.tileSize,
            spriteConfig:{ 
                ...GAME_CONF.spriteConfig,
                skin: gameState.player.skin
            }
        }
        
        const player = new Player(playerData, input);
        player.currentStage = this;
        this.player = player;
        this.entities = [
            ...this.mapElements.map(elementData => new Element(elementData, this.tileSize)),
            ...(gameState.elements || []).map(elementData => new Element(elementData, this.tileSize)),
            ...this.portals.map(portal => Object.assign(new PortalMarker(portal, this.tileSize, gameState.player.level), { stageWidth: this.width })),
            ...(this.spring ? [new SpringMarker(this.spring, this.tileSize, gameState.story?.springRestored)] : []),
            player
        ];
        this.camera.follow(player);
    }

    portalAt(tileX, tileY) {
        return this.portals.find(portal => portal.tileX === tileX && portal.tileY === tileY) || null;
    }

    update(dt) {
        this.entities.forEach(entity => entity.update?.(dt));
        if (this.player) this.camera.follow(this.player);
    }

    isSolid(tileX, tileY) {
        if (!Number.isInteger(tileX) || !Number.isInteger(tileY) ||
            tileX < 0 || tileY < 0 ||
            tileY >= this.mapMatrix.length ||
            tileX >= this.mapMatrix[tileY].length) {
            return true;
        }
        if (this.mapMatrix[tileY][tileX] === 1) {
            return true;
        }
        return this.entities.some(entity =>
            entity instanceof Element &&
            !entity.walkable &&
            tileX >= entity.tileX &&
            tileX < entity.tileX + entity.width &&
            tileY >= entity.tileY &&
            tileY < entity.tileY + entity.height
        );
    }

    render(ctx) {
        ctx.clearRect(0, 0, this.camera.viewportWidth, this.camera.viewportHeight);
        ctx.save();
        try {
            ctx.translate(
                Math.round(-this.camera.x),
                Math.round(-this.camera.y)
            );
            if (this.bakedLayers) {
                ctx.drawImage(this.bakedLayers, 0, 0, this.width, this.height);
            } else {
                ctx.drawImage(
                    AssetManager.getImage(this.background),
                    0,
                    0,
                    this.width,
                    this.height
                );
            }
            [...this.entities]
                .sort((a, b) => a.renderDepth - b.renderDepth)
                .forEach(entity => entity.draw(ctx));
        } finally {
            ctx.restore();
        }
        // Barra de vida del jefe cercano (Nexus_Creatures: BossBase.drawBossBar), en pantalla.
        const boss = this.entities.find(entity => entity.role === 'boss' && !entity.dead &&
            typeof entity.drawBossBar === 'function' && this.player &&
            Math.hypot(entity.cx - this.player.x, entity.cy - this.player.y) < 320);
        if (boss) {
            ctx.save();
            try { boss.drawBossBar(ctx); } finally { ctx.restore(); }
        }
    }
}

export const AssetManager = {
    images: new Map(),
    imageLoads: new Map(),

    loadImage(key, src) {
        if (this.images.has(key)) return Promise.resolve(this.images.get(key));
        if (this.imageLoads.has(key)) return this.imageLoads.get(key);

        const imageLoad = new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => {
                this.images.set(key, image);
                this.imageLoads.delete(key);
                resolve(image);
            };
            image.onerror = () => {
                this.imageLoads.delete(key);
                reject(new Error(`Failed to load image "${src}" for asset "${key}"`));
            };
            image.src = src;
        });

        this.imageLoads.set(key, imageLoad);
        return imageLoad;
    },

    getImage(key) {
        const image = this.images.get(key);
        if (!image) throw new Error(`Image asset "${key}" has not been loaded`);
        return image;
    }
};

export async function loadAssets(mapData) {
    const assets = [
        [mapData.background, mapData.background],
        ...mapData.elements.map(element => [element.image, element.image])
    ];
    await Promise.all(assets.map(([key, source]) => AssetManager.loadImage(key, source)));
}

export class InputHandler {
    constructor() {
        this.keys = new Set();
        window.addEventListener('keydown', event => {
            if (event.key.startsWith('Arrow')) event.preventDefault();
            this.keys.add(event.key);
        });
        window.addEventListener('keyup', event => this.keys.delete(event.key));
        window.addEventListener('blur', () => this.keys.clear());
    }

    isDown(key) {
        return this.keys.has(key);
    }
}

class SpriteAnimator {
    constructor(spriteSheet, frameWidth, frameHeight, animations) {
        this.spriteSheet = spriteSheet;
        this.fw = frameWidth;
        this.fh = frameHeight;
        this.animations = animations;
        this.currentAnimation = null;
        this.currentFrame = 0;
        this.timer = 0;
        this.frameInterval = 0.15;
        this.isPlaying = false;
    }

    play(animName) {
        if (!this.animations[animName]) {
            throw new Error(`Animation "${animName}" not found`);
        }
        if (this.currentAnimation !== animName) {
            this.currentAnimation = animName;
            this.currentFrame = 0;
            this.timer = 0;
        }
        this.isPlaying = true;
    }

    stop() {
        this.isPlaying = false;
        this.currentFrame = 0;
    }

    update(dt) {
        if (!this.isPlaying) return;
        const animation = this.animations[this.currentAnimation];
        if (!animation) throw new Error(`Animation "${this.currentAnimation}" not found`);

        this.timer += dt;
        if (this.timer >= this.frameInterval) {
            const framesToAdvance = Math.floor(this.timer / this.frameInterval);
            this.currentFrame = (this.currentFrame + framesToAdvance) % animation.frames;
            this.timer %= this.frameInterval;
        }
    }

    draw(ctx, x, y, width = this.fw, height = this.fh) {
        const animation = this.animations[this.currentAnimation];
        if (!animation) throw new Error(`Animation "${this.currentAnimation}" not found`);

        ctx.drawImage(
            this.spriteSheet,
            this.currentFrame * this.fw,
            animation.row * this.fh,
            this.fw,
            this.fh,
            x,
            y,
            width,
            height
        );
    }
}

export class Element {
    constructor(data, tileSize = GAME_CONF.tileSize) {
        this.tileX = data.tileX;
        this.tileY = data.tileY;
        this.width = data.width ?? 1;
        this.height = data.height ?? 1;
        this.walkable = data.walkable ?? false;
        this.tileSize = tileSize;
        this.x = this.tileX * this.tileSize;
        this.y = this.tileY * this.tileSize;
        this.drawWidth = this.width * tileSize;
        this.drawHeight = this.height * tileSize;
        this.renderDepth = this.tileY + this.height;
        this.image = AssetManager.getImage(data.image);
    }

    draw(ctx) {
        ctx.drawImage(
            this.image,
            this.x,
            this.y,
            this.drawWidth,
            this.drawHeight
        );
    }
}

export class Entity {
    constructor(tileX, tileY, animator, tileSize = GAME_CONF.tileSize) {
        this.tileX = tileX;
        this.tileY = tileY;
        this.tileSize = tileSize;
        this.x = tileX * this.tileSize;
        this.y = tileY * this.tileSize;
        this.renderDepth = tileY + 1;
        this.speed = 128;
        this.direction = 'down';
        this.isMoving = false;
        this.targetX = this.x;
        this.targetY = this.y;
        this.animator = animator;
    }

    update() {}

    draw(ctx) {
        const scale = Math.min(
            this.tileSize / this.animator.fw,
            this.tileSize / this.animator.fh
        );
        const width = this.animator.fw * scale;
        const height = this.animator.fh * scale;
        this.animator.draw(
            ctx,
            this.x + (this.tileSize - width) / 2,
            this.y + (this.tileSize - height) / 2,
            width,
            height
        );
    }
}

export class Player extends Entity {
    constructor(state, input = new InputHandler()) {
        const sprite = state?.spriteConfig;
        if (!sprite ||
            !Number.isInteger(sprite.frameWidth) || sprite.frameWidth <= 0 ||
            !Number.isInteger(sprite.frameHeight) || sprite.frameHeight <= 0 ||
            !Number.isInteger(sprite.frameCount) || sprite.frameCount <= 0 ||
            !sprite.skin) {
            throw new Error('Player must have a valid spriteConfig');
        }

        const animations = {
            walkdown: { frames: sprite.frameCount, row: 0 },
            walkup: { frames: sprite.frameCount, row: 1 },
            walkleft: { frames: sprite.frameCount, row: 2 },
            walkright: { frames: sprite.frameCount, row: 3 },
            idledown: { frames: 1, row: 0 },
            idleup: { frames: 1, row: 1 },
            idleleft: { frames: 1, row: 2 },
            idleright: { frames: 1, row: 3 }
        };
        const animator = new SpriteAnimator(
            getCharacter(sprite.skin),
            sprite.frameWidth,
            sprite.frameHeight,
            animations
        );
        super(state.x, state.y, animator, state.tileSize ?? GAME_CONF.tileSize);
        this.animator.currentAnimation = 'idledown';
        this.speed = 100;
        this.input = input;
        this.currentStage = null;
    }

    // Corrige la posición con la que guarda el backend (p. ej. si rechaza un paso).
    snapTo(tileX, tileY) {
        this.tileX = tileX;
        this.tileY = tileY;
        this.x = this.targetX = tileX * this.tileSize;
        this.y = this.targetY = tileY * this.tileSize;
        this.isMoving = false;
        this.renderDepth = tileY + 1;
        this.animator.play(`idle${this.direction}`);
    }

    update(dt) {
        if (!this.isMoving) {
            let dx = 0;
            let dy = 0;
            if (this.input.isDown('ArrowLeft') || this.input.isDown('a') || this.input.isDown('A')) {
                dx = -1;
                this.direction = 'left';
            } else if (this.input.isDown('ArrowRight') || this.input.isDown('d') || this.input.isDown('D')) {
                dx = 1;
                this.direction = 'right';
            } else if (this.input.isDown('ArrowUp') || this.input.isDown('w') || this.input.isDown('W')) {
                dy = -1;
                this.direction = 'up';
            } else if (this.input.isDown('ArrowDown') || this.input.isDown('s') || this.input.isDown('S')) {
                dy = 1;
                this.direction = 'down';
            }

            if (dx !== 0 || dy !== 0) {
                const newTileX = this.tileX + dx;
                const newTileY = this.tileY + dy;
                if (!this.currentStage.isSolid(newTileX, newTileY)) {
                    this.animator.play(`walk${this.direction}`);
                    this.tileX = newTileX;
                    this.tileY = newTileY;
                    this.targetX = this.tileX * this.tileSize;
                    this.targetY = this.tileY * this.tileSize;
                    this.isMoving = true;
                    this.currentStage.engine?.hooks?.onPlayerStep?.(this.tileX, this.tileY);
                } else {
                    this.animator.play(`idle${this.direction}`);
                }
            } else {
                this.animator.play(`idle${this.direction}`);
            }
        }

        if (this.isMoving) {
            const step = dt * this.speed;
            if (this.x < this.targetX) this.x = Math.min(this.x + step, this.targetX);
            if (this.x > this.targetX) this.x = Math.max(this.x - step, this.targetX);
            if (this.y < this.targetY) this.y = Math.min(this.y + step, this.targetY);
            if (this.y > this.targetY) this.y = Math.max(this.y - step, this.targetY);

            if (this.x === this.targetX && this.y === this.targetY) {
                this.isMoving = false;
                this.animator.play(`idle${this.direction}`);
            }
        }

        this.renderDepth = this.y / this.tileSize + 1;
        this.animator.update(dt);
    }
}

export class Portal {
    constructor(data) {
        this.engine = data.engine;
        this.targetStageName = data.targetStageName;
        this.isLocked = data.isLocked ?? true;
        this.targetStage = null;
    }

    async unlock() {
        const dataMap = await mapLoader.loadMap(this.targetStageName);
        if (!dataMap || typeof dataMap !== 'object') {
            return // TODO: send message: player cannot access to this map
        }
        this.targetStage = new Stage(dataMap);
        this.engine.addStage(this.targetStageName, this.targetStage);
    }

    open() {
        if (this.isLocked) return;
        this.engine.changeStage(this.targetStage);
    }
}
// Marca visual de un portal del backend (Portal). Se dibuja sobre la tile; el viaje lo
// resuelve el backend al pisarla (POST /players/me/move) o al activarlo (tecla E).
export class PortalMarker {
    constructor(portal, tileSize = GAME_CONF.tileSize, playerLevel = 1) {
        this.portal = portal;
        this.tileX = portal.tileX;
        this.tileY = portal.tileY;
        this.tileSize = tileSize;
        this.x = this.tileX * tileSize;
        this.y = this.tileY * tileSize;
        this.renderDepth = this.tileY + 0.1;
        this.locked = Boolean(portal.locked) || (portal.requiredLevel ?? 1) > playerLevel;
        this.time = 0;
    }

    update(dt) { this.time += dt; }

    draw(ctx) {
        const s = this.tileSize;
        const pulse = 0.55 + 0.25 * Math.sin(this.time * 4);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = this.locked ? '#e76e55' : '#7ddcff';
        ctx.fillRect(this.x + 3, this.y + 3, s - 6, s - 6);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = this.locked ? '#ff5c5c' : '#f7d51d';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x + 2, this.y + 2, s - 4, s - 4);
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        const label = this.locked
            ? (this.portal.energyCost > 0 && (this.portal.requiredLevel ?? 1) <= 1
                ? `${this.portal.label} (${this.portal.energyCost} ENERGIA)`
                : `${this.portal.label} (NV ${this.portal.requiredLevel})`)
            : this.portal.label;
        const w = ctx.measureText(label).width + 8;
        // La etiqueta se mantiene dentro del mapa aunque el portal esté en el borde.
        const worldWidth = this.stageWidth ?? Infinity;
        const cx = Math.min(Math.max(this.x + s / 2, w / 2), worldWidth - w / 2);
        const ly = this.y - 14 < 0 ? this.y + s + 2 : this.y - 14;
        ctx.fillStyle = 'rgba(16, 21, 18, 0.85)';
        ctx.fillRect(cx - w / 2, ly, w, 12);
        ctx.fillStyle = '#fff';
        ctx.fillText(label, cx, ly + 9);
        ctx.restore();
    }
}

// Manantial del Santuario: fuente de vida y energía. Solo dibuja; el servidor decide si cura.
// Apagado/agonizante hasta que el jefe final es derrotado.
export class SpringMarker {
    constructor(spring, tileSize = GAME_CONF.tileSize, restored = false) {
        this.spring = spring;
        this.tileSize = tileSize;
        this.restored = Boolean(restored);
        this.x = spring.tileX * tileSize;
        this.y = spring.tileY * tileSize;
        this.w = spring.width * tileSize;
        this.h = spring.height * tileSize;
        this.renderDepth = spring.tileY + spring.height + 0.05;
        this.time = 0;
    }

    update(dt) { this.time += dt; }

    draw(ctx) {
        const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
        const pulse = this.restored ? 0.75 + 0.2 * Math.sin(this.time * 3) : 0.35 + 0.15 * Math.sin(this.time * 1.5);
        const color = this.restored ? '125, 220, 255' : '150, 120, 190';
        ctx.save();
        const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, this.w * 1.3);
        glow.addColorStop(0, `rgba(${color}, ${pulse})`);
        glow.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(cx - this.w * 1.4, cy - this.h * 1.4, this.w * 2.8, this.h * 2.8);
        ctx.fillStyle = `rgba(${color}, 0.9)`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, this.w / 2 - 4, this.h / 2 - 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = this.restored ? '#f7d51d' : '#6a4c93';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        const label = this.restored ? 'MANANTIAL' : 'MANANTIAL (AGONIZA)';
        const w = ctx.measureText(label).width + 8;
        ctx.fillStyle = 'rgba(16, 21, 18, 0.85)';
        ctx.fillRect(cx - w / 2, this.y - 16, w, 12);
        ctx.fillStyle = '#fff';
        ctx.fillText(label, cx, this.y - 7);
        ctx.restore();
    }
}
