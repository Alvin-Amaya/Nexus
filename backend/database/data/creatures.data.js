// GENERADO a partir de Nexus_Creatures (creatures/index.js, spriteData.js, README) y Nexus_Inventory (data/creatureCatalog.js, systems/LootSystem.js).
// Datos originales sin modificar (nombres, roles, variantes, tipos, tasas de captura,
// estadísticas de tiempo real, sprites y tablas de botín). No editar a mano salvo para
// corregir datos de origen.
module.exports = [
  {
    "code": "luminan",
    "name": "Luminan",
    "role": "boss",
    "kind": "especie",
    "model": "luminan",
    "zones": [
      "santuario"
    ],
    "types": [
      "fuego",
      "luz"
    ],
    "captureRate": 0.1,
    "capturable": true,
    "realtime": {
      "maxHp": 260,
      "speed": 42,
      "damage": 2,
      "size": 48,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "luminan.png",
      "fw": 24,
      "fh": 32,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "core_luminan",
        "chance": 1,
        "min": 1,
        "max": 1
      },
      {
        "id": "eternal_wax",
        "chance": 1,
        "min": 2,
        "max": 4
      },
      {
        "id": "potion_large",
        "chance": 0.6,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_ultra",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "luminan_tear",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Gato-vela. 3 fases: bolas de fuego/charcos de cera → anillos de fuego + invoca Ignis Dorado → explosión de cera e infierno en espiral. Llama con halo de luz."
  },
  {
    "code": "bolso",
    "name": "Bolso",
    "role": "boss",
    "kind": "especie",
    "model": "bolso",
    "zones": [
      "bosque"
    ],
    "types": [
      "hongo",
      "anfibio"
    ],
    "captureRate": 0.1,
    "capturable": true,
    "realtime": {
      "maxHp": 300,
      "speed": 48,
      "damage": 2,
      "size": 48,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "bolso.png",
      "fw": 24,
      "fh": 32,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "core_bolso",
        "chance": 1,
        "min": 1,
        "max": 1
      },
      {
        "id": "dry_spores",
        "chance": 1,
        "min": 2,
        "max": 4
      },
      {
        "id": "potion_large",
        "chance": 0.6,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_natural",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "solar_feather",
        "chance": 0.2,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Rana con sombrero de seta. Salto con onda de choque, nubes de esporas, pisotones en línea, invoca Kira/Gatongo, berrinche con doble anillo."
  },
  {
    "code": "ambar",
    "name": "Ámbar",
    "role": "boss",
    "kind": "especie",
    "model": "ambar",
    "zones": [
      "hielo"
    ],
    "types": [
      "hielo",
      "bestia"
    ],
    "captureRate": 0.08,
    "capturable": true,
    "realtime": {
      "maxHp": 400,
      "speed": 28,
      "damage": 3,
      "size": 64,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "ambar.png",
      "fw": 40,
      "fh": 28,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "core_ambar",
        "chance": 1,
        "min": 1,
        "max": 1
      },
      {
        "id": "frost_crystal",
        "chance": 1,
        "min": 3,
        "max": 5
      },
      {
        "id": "elixir",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_glacial",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "nexus_shard",
        "chance": 0.25,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Tortuga de astas. Aura de escarcha que ralentiza, abanico de esquirlas, nova de hielo, caparazón invulnerable, ventisca."
  },
  {
    "code": "aurelio",
    "name": "Aurelio",
    "role": "guardian",
    "kind": "especie",
    "model": "aurelio",
    "zones": [
      "pueblo"
    ],
    "types": [
      "bestia"
    ],
    "captureRate": 0,
    "capturable": false,
    "realtime": {
      "maxHp": 200,
      "speed": 56,
      "damage": 6,
      "size": 40,
      "flying": false,
      "hostile": false
    },
    "sprite": {
      "file": "aurelio.png",
      "fw": 24,
      "fh": 28,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [],
    "description": "Ogro protector. **No daña al jugador ni puede ser herido por él.** Patrulla, saluda (`interact()`), aplasta a criaturas hostiles en su zona de guardia."
  },
  {
    "code": "fenrir",
    "name": "Fenrir",
    "role": "boss",
    "kind": "especie",
    "model": "fenrir",
    "zones": [
      "desierto"
    ],
    "types": [
      "insecto"
    ],
    "captureRate": 0.08,
    "capturable": true,
    "realtime": {
      "maxHp": 340,
      "speed": 74,
      "damage": 3,
      "size": 48,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "fenrir.png",
      "fw": 28,
      "fh": 32,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "core_fenrir",
        "chance": 1,
        "min": 1,
        "max": 1
      },
      {
        "id": "chitin_plate",
        "chance": 1,
        "min": 2,
        "max": 4
      },
      {
        "id": "elixir",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_ultra",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "ancient_coin",
        "chance": 0.5,
        "min": 1,
        "max": 3
      }
    ],
    "description": "Hormiga guerrera. Escudo (daño frontal ×0,25), combo de 3 tajos, embestida, torbellino de arena, invoca aliados, reaparece a la espalda."
  },
  {
    "code": "bartolomeo",
    "name": "Bartolomeo",
    "role": "common",
    "kind": "especie",
    "model": "bartolomeo",
    "zones": [
      "pueblo"
    ],
    "types": [
      "bestia"
    ],
    "captureRate": 0.5,
    "capturable": true,
    "realtime": {
      "maxHp": 14,
      "speed": 38,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "bartolomeo.png",
      "fw": 16,
      "fh": 16,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "hedgehog_quill",
        "chance": 0.6,
        "min": 1,
        "max": 2
      },
      {
        "id": "potion_small",
        "chance": 0.2,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Erizo tímido: se enrosca, rueda (daño por contacto) y queda mareado."
  },
  {
    "code": "gactus",
    "name": "Gactus",
    "role": "common",
    "kind": "especie",
    "model": "gactus",
    "zones": [
      "desierto"
    ],
    "types": [
      "planta",
      "bestia"
    ],
    "captureRate": 0.4,
    "capturable": true,
    "realtime": {
      "maxHp": 18,
      "speed": 55,
      "damage": 2,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "gactus.png",
      "fw": 18,
      "fh": 16,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "cactus_thorn",
        "chance": 0.7,
        "min": 1,
        "max": 3
      },
      {
        "id": "capsule_basic",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Emboscador camuflado: salta al acercarte; suelta espinas al ser herido."
  },
  {
    "code": "gatongo",
    "name": "Gatongo",
    "role": "common",
    "kind": "especie",
    "model": "gatongo",
    "zones": [
      "bosque"
    ],
    "types": [
      "hongo",
      "bestia"
    ],
    "captureRate": 0.45,
    "capturable": true,
    "realtime": {
      "maxHp": 16,
      "speed": 28,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "gatongo.png",
      "fw": 18,
      "fh": 18,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "dry_spores",
        "chance": 0.6,
        "min": 1,
        "max": 2
      },
      {
        "id": "mushroom_stew",
        "chance": 0.12,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Tímido: se aleja si te acercas y suelta nubes de esporas (daño + ralentiza)."
  },
  {
    "code": "ignis",
    "name": "Ignis",
    "role": "common",
    "kind": "especie",
    "model": "ignis",
    "zones": [
      "bosque"
    ],
    "types": [
      "planta"
    ],
    "captureRate": 0.55,
    "capturable": true,
    "realtime": {
      "maxHp": 10,
      "speed": 85,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "ignis.png",
      "fw": 16,
      "fh": 16,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "moss_fiber",
        "chance": 0.6,
        "min": 1,
        "max": 2
      },
      {
        "id": "potion_small",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Saltitos; huye. Acorralado/agobiado embiste una vez."
  },
  {
    "code": "kira",
    "name": "Kira",
    "role": "common",
    "kind": "especie",
    "model": "kira",
    "zones": [
      "bosque",
      "santuario"
    ],
    "types": [
      "hongo"
    ],
    "captureRate": 0.45,
    "capturable": true,
    "realtime": {
      "maxHp": 16,
      "speed": 34,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "kira.png",
      "fw": 18,
      "fh": 20,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "dry_spores",
        "chance": 0.6,
        "min": 1,
        "max": 2
      },
      {
        "id": "potion_small",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Mantiene la distancia y dispara abanico de 3 esporas (ralentizan)."
  },
  {
    "code": "manuelitos",
    "name": "Manuelitos",
    "role": "common",
    "kind": "especie",
    "model": "manuelitos",
    "zones": [
      "desierto"
    ],
    "types": [
      "roca",
      "planta"
    ],
    "captureRate": 0.3,
    "capturable": true,
    "realtime": {
      "maxHp": 40,
      "speed": 24,
      "damage": 2,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "manuelitos.png",
      "fw": 20,
      "fh": 18,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "amber_resin",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "stone_flower",
        "chance": 0.06,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion",
        "chance": 0.12,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Lento y resistente; pisotón con aviso y onda de choque."
  },
  {
    "code": "planta1",
    "name": "Planta 1",
    "role": "common",
    "kind": "especie",
    "model": "planta1",
    "zones": [
      "bosque"
    ],
    "types": [
      "planta"
    ],
    "captureRate": 0.3,
    "capturable": true,
    "realtime": {
      "maxHp": 30,
      "speed": 0,
      "damage": 3,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "planta1.png",
      "fw": 22,
      "fh": 18,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "moss_fiber",
        "chance": 0.5,
        "min": 1,
        "max": 2
      },
      {
        "id": "amber_resin",
        "chance": 0.25,
        "min": 1,
        "max": 1
      },
      {
        "id": "balm",
        "chance": 0.1,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Enraizada. Muerde de cerca (ralentiza) y hace brotar zarzas bajo el jugador."
  },
  {
    "code": "planta2",
    "name": "Planta 2",
    "role": "common",
    "kind": "especie",
    "model": "planta2",
    "zones": [
      "bosque"
    ],
    "types": [
      "planta"
    ],
    "captureRate": 0.35,
    "capturable": true,
    "realtime": {
      "maxHp": 16,
      "speed": 0,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "planta2.png",
      "fw": 18,
      "fh": 24,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "dry_spores",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "moss_fiber",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "balm",
        "chance": 0.1,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Enraizada. Torreta: ráfagas de 2 gotas de ácido."
  },
  {
    "code": "producto666",
    "name": "Producto 666",
    "role": "common",
    "kind": "especie",
    "model": "producto666",
    "zones": [
      "desierto",
      "santuario"
    ],
    "types": [
      "espectro",
      "insecto"
    ],
    "captureRate": 0.25,
    "capturable": true,
    "realtime": {
      "maxHp": 12,
      "speed": 75,
      "damage": 1,
      "size": 32,
      "flying": true,
      "hostile": true
    },
    "sprite": {
      "file": "producto666.png",
      "fw": 24,
      "fh": 24,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "ancient_coin",
        "chance": 0.15,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_umbral",
        "chance": 0.08,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion_small",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Voladora (ignora obstáculos): merodea, orbita, avisa y pica."
  },
  {
    "code": "tizon",
    "name": "Tizón",
    "role": "common",
    "kind": "especie",
    "model": "tizon",
    "zones": [
      "bosque"
    ],
    "types": [
      "roca",
      "planta"
    ],
    "captureRate": 0.15,
    "capturable": true,
    "realtime": {
      "maxHp": 90,
      "speed": 30,
      "damage": 3,
      "size": 48,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "tizon.png",
      "fw": 28,
      "fh": 26,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "moss_fiber",
        "chance": 0.8,
        "min": 2,
        "max": 3
      },
      {
        "id": "living_bark",
        "chance": 0.5,
        "min": 1,
        "max": 1
      },
      {
        "id": "amber_resin",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion_large",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Gigante lento: golpe de puños con aviso; regenera con el musgo."
  },
  {
    "code": "vortice",
    "name": "Vórtice",
    "role": "common",
    "kind": "especie",
    "model": "vortice",
    "zones": [
      "bosque"
    ],
    "types": [
      "madera"
    ],
    "captureRate": 0.25,
    "capturable": true,
    "realtime": {
      "maxHp": 40,
      "speed": 45,
      "damage": 2,
      "size": 40,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "vortice.png",
      "fw": 22,
      "fh": 24,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "living_bark",
        "chance": 0.8,
        "min": 1,
        "max": 3
      },
      {
        "id": "amber_resin",
        "chance": 0.25,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Peonza: gira en espiral persiguiendo; después queda mareado (+50 % daño recibido)."
  },
  {
    "code": "zenits",
    "name": "Zenits",
    "role": "common",
    "kind": "especie",
    "model": "zenits",
    "zones": [
      "pueblo"
    ],
    "types": [
      "duende"
    ],
    "captureRate": 0.4,
    "capturable": true,
    "realtime": {
      "maxHp": 20,
      "speed": 62,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "zenits.png",
      "fw": 18,
      "fh": 22,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "moss_fiber",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion_small",
        "chance": 0.25,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_basic",
        "chance": 0.2,
        "min": 1,
        "max": 1
      },
      {
        "id": "lucky_feather",
        "chance": 0.01,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Pincha y se retira; huye con poca vida."
  },
  {
    "code": "bartolomeo_nevado",
    "name": "Bartolomeo Nevado",
    "role": "common",
    "kind": "variante",
    "model": "bartolomeo",
    "zones": [
      "hielo"
    ],
    "types": [
      "bestia",
      "hielo"
    ],
    "captureRate": 0.45,
    "capturable": true,
    "realtime": {
      "maxHp": 16,
      "speed": 38,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "bartolomeo_nevado.png",
      "fw": 16,
      "fh": 16,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "hedgehog_quill",
        "chance": 0.5,
        "min": 1,
        "max": 2
      },
      {
        "id": "frost_crystal",
        "chance": 0.15,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion_small",
        "chance": 0.2,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Misma clase y modelo; rueda más lento pero ralentiza al tocar."
  },
  {
    "code": "ignis_violeta",
    "name": "Ignis Violeta",
    "role": "common",
    "kind": "variante",
    "model": "ignis",
    "zones": [
      "bosque"
    ],
    "types": [
      "planta"
    ],
    "captureRate": 0.45,
    "capturable": true,
    "realtime": {
      "maxHp": 12,
      "speed": 70,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "ignis_violeta.png",
      "fw": 16,
      "fh": 16,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "moss_fiber",
        "chance": 0.5,
        "min": 1,
        "max": 2
      },
      {
        "id": "dry_spores",
        "chance": 0.2,
        "min": 1,
        "max": 1
      },
      {
        "id": "moss_nectar",
        "chance": 0.08,
        "min": 1,
        "max": 1
      }
    ],
    "description": "`mode:'sniper'`: mantiene distancia y dispara polen violeta."
  },
  {
    "code": "ignis_dorado",
    "name": "Ignis Dorado",
    "role": "common",
    "kind": "variante",
    "model": "ignis",
    "zones": [
      "santuario"
    ],
    "types": [
      "planta",
      "luz"
    ],
    "captureRate": 0.4,
    "capturable": true,
    "realtime": {
      "maxHp": 10,
      "speed": 115,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "ignis_dorado.png",
      "fw": 16,
      "fh": 16,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "moss_fiber",
        "chance": 0.5,
        "min": 1,
        "max": 2
      },
      {
        "id": "amber_resin",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_super",
        "chance": 0.08,
        "min": 1,
        "max": 1
      }
    ],
    "description": "`mode:'darter'`: rodea al jugador y se lanza a mordisquear."
  },
  {
    "code": "kira_escarcha",
    "name": "Kira Escarcha",
    "role": "common",
    "kind": "variante",
    "model": "kira",
    "zones": [
      "hielo"
    ],
    "types": [
      "hongo",
      "hielo"
    ],
    "captureRate": 0.38,
    "capturable": true,
    "realtime": {
      "maxHp": 18,
      "speed": 30,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "kira_escarcha.png",
      "fw": 18,
      "fh": 20,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "dry_spores",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "frost_crystal",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion_small",
        "chance": 0.15,
        "min": 1,
        "max": 1
      }
    ],
    "description": "5 esquirlas de hielo en abanico (ralentizan más)."
  },
  {
    "code": "manuelitos_nieve",
    "name": "Manuelitos Nieve",
    "role": "common",
    "kind": "variante",
    "model": "manuelitos",
    "zones": [
      "hielo"
    ],
    "types": [
      "roca",
      "hielo"
    ],
    "captureRate": 0.27,
    "capturable": true,
    "realtime": {
      "maxHp": 36,
      "speed": 24,
      "damage": 2,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "manuelitos_nieve.png",
      "fw": 20,
      "fh": 18,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "frost_crystal",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "stone_flower",
        "chance": 0.06,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion",
        "chance": 0.12,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Pisotón que ralentiza (`freeze:0.5`)."
  },
  {
    "code": "manuelitos_pilar",
    "name": "Manuelitos Pilar",
    "role": "common",
    "kind": "variante",
    "model": "manuelitos",
    "zones": [
      "santuario",
      "desierto"
    ],
    "types": [
      "roca"
    ],
    "captureRate": 0.22,
    "capturable": true,
    "realtime": {
      "maxHp": 50,
      "speed": 0,
      "damage": 2,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "manuelitos_pilar.png",
      "fw": 14,
      "fh": 24,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "amber_resin",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "fossil_spiral",
        "chance": 0.08,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion",
        "chance": 0.1,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Clase propia `ManuelitosPilar`: centinela inmóvil que lanza piedras."
  },
  {
    "code": "planta2_escarchada",
    "name": "Planta 2 Escarchada",
    "role": "common",
    "kind": "variante",
    "model": "planta2",
    "zones": [
      "hielo"
    ],
    "types": [
      "planta",
      "hielo"
    ],
    "captureRate": 0.3,
    "capturable": true,
    "realtime": {
      "maxHp": 18,
      "speed": 0,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "planta2_escarchada.png",
      "fw": 18,
      "fh": 24,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "frost_crystal",
        "chance": 0.35,
        "min": 1,
        "max": 1
      },
      {
        "id": "moss_fiber",
        "chance": 0.3,
        "min": 1,
        "max": 1
      },
      {
        "id": "balm",
        "chance": 0.1,
        "min": 1,
        "max": 1
      }
    ],
    "description": "Ráfaga de 3 esquirlas que ralentizan."
  },
  {
    "code": "zenits_arenas",
    "name": "Zenits Arenas",
    "role": "common",
    "kind": "variante",
    "model": "zenits",
    "zones": [
      "desierto"
    ],
    "types": [
      "duende"
    ],
    "captureRate": 0.35,
    "capturable": true,
    "realtime": {
      "maxHp": 22,
      "speed": 58,
      "damage": 1,
      "size": 32,
      "flying": false,
      "hostile": true
    },
    "sprite": {
      "file": "zenits_arenas.png",
      "fw": 18,
      "fh": 22,
      "cols": 4,
      "rows": 5,
      "scale": 2
    },
    "loot": [
      {
        "id": "cactus_thorn",
        "chance": 0.4,
        "min": 1,
        "max": 1
      },
      {
        "id": "potion_small",
        "chance": 0.25,
        "min": 1,
        "max": 1
      },
      {
        "id": "capsule_basic",
        "chance": 0.2,
        "min": 1,
        "max": 1
      },
      {
        "id": "ancient_coin",
        "chance": 0.1,
        "min": 1,
        "max": 1
      }
    ],
    "description": "`thrower:true`: lanza el tenedor como búmeran y mantiene distancia."
  }
];
