// Crea o restablece una cuenta de DEMOSTRACIÓN con todo desbloqueado.
// No toca a los demás jugadores ni cambia el flujo normal del juego.
// Uso: npm run seed:demo            -> todo desbloqueado, jefes SIN derrotar (para mostrar los combates)
//      npm run seed:demo -- --keys   -> además con las 4 llaves (puerta final abierta, para mostrar el jefe final)
// Requiere haber ejecutado antes npm run db:setup
require('dotenv').config();
const bcrypt = require('bcrypt');
const {
    sequelize, User, Player, PlayerMap, PlayerCreature, CreatureSpecies,
    Inventory, Item, GameMap, EventLog, PlayerBossProgress, Battle, Encounter
} = require('../src/models');
const rules = require('../src/utils/lore-rules');
const WITH_KEYS = process.argv.includes('--keys');

const EMAIL = process.env.DEMO_EMAIL || 'demo@nexus.com';
const PASSWORD = process.env.DEMO_PASSWORD || 'Demo12345';
const NAME = 'Demo Nexus';

async function main() {
    await sequelize.authenticate();
    const maps = await GameMap.findAll({ where: { active: true } });
    const start = maps.find(m => m.id === 'santuario') || maps[0];
    if (!start) throw new Error('No hay mapas. Ejecuta primero: npm run db:setup');
    // Los jefes y protectores no se capturan: la cuenta demo tiene las demás especies.
    const species = (await CreatureSpecies.findAll({ order: [['id', 'ASC']] })).filter(s => s.capturable !== false && !rules.isBossRole(s.role));
    const items = await Item.findAll();
    if (!species.length || !items.length) throw new Error('Faltan datos. Ejecuta primero: npm run db:setup');

    await sequelize.transaction(async (t) => {
        const hash = await bcrypt.hash(PASSWORD, Number(process.env.BCRYPT_ROUNDS) || 12);
        let user = await User.findOne({ where: { email: EMAIL }, transaction: t });
        if (user) await user.update({ passwordHash: hash }, { transaction: t });
        else user = await User.create({ email: EMAIL, passwordHash: hash }, { transaction: t });

        const pos = start.playerStart || { tileX: 20, tileY: 22 };
        const data = {
            name: NAME, skin: 'hero1', level: 20, experience: 0, health: 300, maxHealth: 300,
            money: 99999, // energía currentMapId: start.id, tileX: pos.tileX, tileY: pos.tileY,
            progress: {}, activeEffects: null
        };
        let player = await Player.findOne({ where: { userId: user.id }, transaction: t });
        if (player) await player.update(data, { transaction: t });
        else player = await Player.create({ userId: user.id, ...data }, { transaction: t });

        // Se cierran combates y encuentros previos (los combates referencian a las criaturas).
        await Battle.destroy({ where: { playerId: player.id }, transaction: t });
        await Encounter.destroy({ where: { playerId: player.id }, transaction: t });

        // Todos los mapas desbloqueados.
        await PlayerMap.destroy({ where: { playerId: player.id }, transaction: t });
        await PlayerMap.bulkCreate(maps.map(m => ({ playerId: player.id, mapId: m.id })), { transaction: t });

        // Progreso de jefes: se restablece (opcionalmente con las 4 llaves).
        await PlayerBossProgress.destroy({ where: { playerId: player.id }, transaction: t });
        if (WITH_KEYS) {
            await PlayerBossProgress.bulkCreate(Object.entries(rules.BOSSES).map(([code, d]) => ({ playerId: player.id, bossCode: code, keyCode: d.item, defeatedAt: new Date() })), { transaction: t });
        }

        // Una criatura de cada especie (las 6 primeras en el equipo), nivel 25.
        await PlayerCreature.destroy({ where: { playerId: player.id }, transaction: t });
        const lvl = 25, bonus = 1 + (lvl - 1) * 0.08;
        await PlayerCreature.bulkCreate(species.map((s, i) => {
            const hp = Math.round(s.baseHealth * bonus);
            return {
                playerId: player.id, speciesId: s.id, nickname: null, level: lvl, health: hp, maxHealth: hp,
                attack: Math.round(s.baseAttack * bonus), defense: Math.round(s.baseDefense * bonus),
                inSquad: i < 6
            };
        }), { transaction: t });

        // Muchos objetos de todas las categorías (respeta el límite de pila; los de misión x1).
        await Inventory.destroy({ where: { playerId: player.id }, transaction: t });
        await Inventory.bulkCreate(items.filter(it => it.category !== 'quest').map(it => ({
            playerId: player.id, itemId: it.id,
            quantity: Math.min(it.stackMax || 99, it.category === 'quest' ? 1 : 30)
        })), { transaction: t });

        await EventLog.create({ playerId: player.id, type: 'registration',
            message: `Cuenta de demostración lista: todos los mundos abiertos${WITH_KEYS ? ' y las 4 llaves reunidas' : ''}.` }, { transaction: t });

        console.log(`Cuenta demo lista (${maps.length} mapas, ${species.length} criaturas, objetos de todas las categorías).`);
    });
    console.log(`  Correo:     ${EMAIL}\n  Contraseña: ${PASSWORD}`);
}

main().then(() => process.exit(0)).catch(e => { console.error('Error:', e.message); process.exit(1); });
