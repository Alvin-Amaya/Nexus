
const {
    Player,
    Encounter,
    CreatureSpecies,
    PlayerCreature,
    Battle,
    EventLog
} = require('../models');

const HttpError = require('../utils/http-error');

// Inicia un combate contra un encuentro activo.
async function start(userId, encounterId, creatureId) {
    const player = await Player.findOne({ where: { userId } });

    const encounter = await Encounter.findOne({
        where: {
            id: encounterId,
            playerId: player.id,
            status: 'active'
        },
        include: [
            { model: CreatureSpecies, as: 'species' }
        ]
    });

    if (!encounter) {
        throw new HttpError(404, 'Encuentro activo no encontrado.');
    }

    const creature = await PlayerCreature.findOne({
        where: {
            id: creatureId,
            playerId: player.id,
            inSquad: true
        }
    });

    if (!creature) {
        throw new HttpError(400, 'Selecciona una criatura de tu equipo.');
    }

    if (creature.health <= 0) {
        throw new HttpError(400, 'La criatura seleccionada no tiene salud.');
    }

    // Evita que un jugador tenga más de un combate activo.
    const existingBattle = await Battle.findOne({
        where: {
            playerId: player.id,
            status: 'active'
        }
    });

    if (existingBattle) {
        throw new HttpError(409, 'Ya tienes un combate activo.');
    }

    const battle = await Battle.create({
        playerId: player.id,
        encounterId: encounter.id,
        playerCreatureId: creature.id,
        playerHealth: creature.health,
        enemyHealth: encounter.health,
        log: [
            `¡${creature.nickname || 'Tu criatura'} se enfrenta a ${encounter.species.name}!`
        ]
    });

    await EventLog.create({
        playerId: player.id,
        type: 'battle_started',
        message: `Comenzó el combate contra ${encounter.species.name}.`
    });

    return present(battle, encounter, creature);
}

// Construye la respuesta del combate para mantener un formato uniforme.
function present(battle, encounter, creature) {
    return {
        id: battle.id,
        status: battle.status,
        turn: battle.turn,
        player: {
            creatureId: creature.id,
            name: creature.nickname || creature.species?.name,
            health: battle.playerHealth
        },
        enemy: {
            encounterId: encounter.id,
            name: encounter.species?.name,
            health: battle.enemyHealth,
            maxHealth: encounter.maxHealth
        },
        log: battle.log
    };
}

// Procesa una acción del jugador y resuelve el turno del enemigo.
async function act(userId, battleId, action = 'attack') {
    const player = await Player.findOne({ where: { userId } });

    const battle = await Battle.findOne({
        where: {
            id: battleId,
            playerId: player.id,
            status: 'active'
        }
    });

    if (!battle) {
        throw new HttpError(404, 'Combate activo no encontrado.');
    }

    const creature = await PlayerCreature.findByPk(
        battle.playerCreatureId,
        {
            include: [
                { model: CreatureSpecies, as: 'species' }
            ]
        }
    );

    const encounter = await Encounter.findByPk(
        battle.encounterId,
        {
            include: [
                { model: CreatureSpecies, as: 'species' }
            ]
        }
    );

    if (!creature || !encounter) {
        throw new HttpError(404, 'No se pudo recuperar el estado del combate.');
    }

    if (action !== 'attack' && action !== 'defend') {
        throw new HttpError(400, 'Acción no válida.');
    }

    let log = [...battle.log];
    let damage = 0;

    // Resuelve la acción elegida por el jugador.
    if (action === 'attack') {
        damage = Math.max(
            1,
            creature.attack -
            encounter.species.baseDefense -
            Math.floor(encounter.level / 2)
        );

        battle.enemyHealth = Math.max(0, battle.enemyHealth - damage);

        log.push(`${creature.species.name} causó ${damage} de daño.`);
    } else {
        log.push(`${creature.species.name} se preparó para defenderse.`);
    }

    // Si el enemigo llega a cero de salud, termina el combate con victoria.
    if (battle.enemyHealth <= 0) {
        battle.status = 'won';
        battle.turn = 'finished';

        encounter.health = 0;
        encounter.status = 'defeated';

        // La experiencia acumulada puede provocar varios niveles consecutivos.
        creature.experience += 20 + encounter.level * 5;

        let exp = creature.experience;

        while (exp >= creature.level * 30) {
            exp -= creature.level * 30;
            creature.level++;
            creature.maxHealth += 5;
            creature.attack += 2;
            creature.defense += 1;
        }

        creature.experience = exp;
        await creature.save();

        // También se recompensa al jugador por completar el combate.
        const playerExp = 10 + encounter.level * 5;

        player.experience += playerExp;

        while (player.experience >= player.level * 100) {
            player.experience -= player.level * 100;
            player.level++;
            player.maxHealth += 10;
            player.health = Math.min(
                player.maxHealth,
                player.health + 10
            );
        }

        await player.save();

        log.push('¡Victoria! Has ganado experiencia.');
    } else {
        // El daño recibido se reduce cuando el jugador eligió defenderse.
        const enemyDamage = Math.max(
            1,
            encounter.species.baseAttack +
            encounter.level -
            creature.defense -
            (action === 'defend'
                ? Math.floor(creature.defense / 2)
                : 0)
        );

        battle.playerHealth = Math.max(
            0,
            battle.playerHealth - enemyDamage
        );

        log.push(`${encounter.species.name} causó ${enemyDamage} de daño.`);

        if (battle.playerHealth <= 0) {
            battle.status = 'lost';
            battle.turn = 'finished';

            creature.health = 0;

            log.push('Tu criatura fue derrotada.');
        } else {
            battle.turn = 'player';
        }
    }

    // Limita el historial para evitar que el registro crezca indefinidamente.
    battle.log = log.slice(-30);

    await battle.save();

    encounter.health = battle.enemyHealth;
    await encounter.save();

    creature.health = battle.playerHealth;
    await creature.save();

    // Registra el resultado únicamente cuando el combate ha terminado.
    if (battle.status !== 'active') {
        await EventLog.create({
            playerId: player.id,
            type: 'battle_finished',
            message: battle.status === 'won'
                ? 'Ganaste el combate.'
                : 'Perdiste el combate.',
            data: {
                battleId: battle.id,
                status: battle.status
            }
        });
    }

    return {
        id: battle.id,
        status: battle.status,
        turn: battle.turn,
        player: {
            creatureId: creature.id,
            name: creature.nickname || creature.species.name,
            health: battle.playerHealth
        },
        enemy: {
            encounterId: encounter.id,
            name: encounter.species.name,
            health: battle.enemyHealth,
            maxHealth: encounter.maxHealth
        },
        log: battle.log
    };
}

// Recupera el combate activo del jugador, si existe.
async function getActive(userId) {
    const player = await Player.findOne({ where: { userId } });

    const battle = await Battle.findOne({
        where: {
            playerId: player.id,
            status: 'active'
        }
    });

    if (!battle) {
        return null;
    }

    const encounter = await Encounter.findByPk(
        battle.encounterId,
        {
            include: [
                { model: CreatureSpecies, as: 'species' }
            ]
        }
    );

    const creature = await PlayerCreature.findByPk(
        battle.playerCreatureId,
        {
            include: [
                { model: CreatureSpecies, as: 'species' }
            ]
        }
    );

    return present(battle, encounter, creature);
}

module.exports = {
    start,
    act,
    getActive
};
