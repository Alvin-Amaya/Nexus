// GENERADO a partir de Nexus_Inventory (src/items/*.js, iconData.js, categories.js).
// Datos originales sin modificar (nombres, roles, variantes, tipos, tasas de captura,
// estadísticas de tiempo real, sprites y tablas de botín). No editar a mano salvo para
// corregir datos de origen.
module.exports = {
  "categories": [
    {
      "id": "healing",
      "label": "Curaciones",
      "short": "Curación",
      "iconItem": "potion",
      "color": "#e8404f"
    },
    {
      "id": "capsule",
      "label": "Cápsulas de captura",
      "short": "Cápsulas",
      "iconItem": "capsule_basic",
      "color": "#3a7fd0"
    },
    {
      "id": "special",
      "label": "Objetos especiales",
      "short": "Especial",
      "iconItem": "vigor_tonic",
      "color": "#f5d442"
    },
    {
      "id": "material",
      "label": "Materiales",
      "short": "Material",
      "iconItem": "amber_resin",
      "color": "#e8932f"
    },
    {
      "id": "collectible",
      "label": "Coleccionables",
      "short": "Colecc.",
      "iconItem": "ancient_coin",
      "color": "#b06ae0"
    },
    {
      "id": "quest",
      "label": "Objetos de misión",
      "short": "Misión",
      "iconItem": "sanctuary_key",
      "color": "#58c35a"
    }
  ],
  "rarities": {
    "common": {
      "label": "Común",
      "color": "#b8bcc8",
      "order": 0
    },
    "uncommon": {
      "label": "Poco común",
      "color": "#58c35a",
      "order": 1
    },
    "rare": {
      "label": "Raro",
      "color": "#4f9ee0",
      "order": 2
    },
    "epic": {
      "label": "Épico",
      "color": "#b06ae0",
      "order": 3
    },
    "legendary": {
      "label": "Legendario",
      "color": "#f3a63d",
      "order": 4
    }
  },
  "items": [
    {
      "id": "potion_small",
      "name": "Poción Menor",
      "category": "healing",
      "rarity": "common",
      "stackMax": 99,
      "value": 20,
      "description": "Un frasquito de savia dulce que cierra los rasguños pequeños.",
      "effect": {
        "type": "heal",
        "flat": 20
      },
      "icon": "healing/potion_small.png"
    },
    {
      "id": "potion",
      "name": "Poción de Salud",
      "category": "healing",
      "rarity": "common",
      "stackMax": 99,
      "value": 50,
      "description": "La poción de todos los viajeros. Sabe a fresa y a bosque.",
      "effect": {
        "type": "heal",
        "flat": 50
      },
      "icon": "healing/potion.png"
    },
    {
      "id": "potion_large",
      "name": "Poción Mayor",
      "category": "healing",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 120,
      "description": "Curación mejorada, destilada con resina de ámbar. Recupera mucha vida de golpe.",
      "effect": {
        "type": "heal",
        "flat": 120
      },
      "icon": "healing/potion_large.png"
    },
    {
      "id": "elixir",
      "name": "Elixir Nexus",
      "category": "healing",
      "rarity": "rare",
      "stackMax": 20,
      "value": 400,
      "description": "Curación especial: restaura toda la salud y elimina cualquier estado alterado.",
      "effect": {
        "type": "heal",
        "percent": 1,
        "cure": "all"
      },
      "icon": "healing/elixir.png"
    },
    {
      "id": "balm",
      "name": "Bálsamo Purificador",
      "category": "healing",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 60,
      "description": "Pasta de hierbas que cura veneno, quemaduras, congelación y ralentización.",
      "effect": {
        "type": "cure",
        "statuses": [
          "poison",
          "burn",
          "freeze",
          "slow"
        ]
      },
      "icon": "healing/balm.png"
    },
    {
      "id": "mushroom_stew",
      "name": "Caldo de Setas",
      "category": "healing",
      "rarity": "common",
      "stackMax": 30,
      "value": 45,
      "description": "Caldo caliente de setas del bosque. Repone fuerzas y limpia el veneno.",
      "effect": {
        "type": "heal",
        "flat": 40,
        "cure": [
          "poison"
        ]
      },
      "icon": "healing/mushroom_stew.png"
    },
    {
      "id": "moss_nectar",
      "name": "Néctar de Musgo",
      "category": "healing",
      "rarity": "uncommon",
      "stackMax": 30,
      "value": 80,
      "description": "Néctar vivo que cura poco a poco: 4 PS por segundo durante 10 segundos.",
      "effect": {
        "type": "regen",
        "perSecond": 4,
        "duration": 10
      },
      "icon": "healing/moss_nectar.png"
    },
    {
      "id": "solar_feather",
      "name": "Pluma Solar",
      "category": "healing",
      "rarity": "rare",
      "stackMax": 20,
      "value": 300,
      "description": "Una pluma cálida que devuelve a una criatura debilitada a la vida con la mitad de su salud.",
      "effect": {
        "type": "revive",
        "percent": 0.5
      },
      "icon": "healing/solar_feather.png"
    },
    {
      "id": "luminan_tear",
      "name": "Lágrima de Luminan",
      "category": "healing",
      "rarity": "epic",
      "stackMax": 5,
      "value": 900,
      "description": "Cera líquida del jefe del Santuario. Revive a una criatura con toda su salud.",
      "effect": {
        "type": "revive",
        "percent": 1,
        "cure": true
      },
      "icon": "healing/luminan_tear.png"
    },
    {
      "id": "capsule_basic",
      "name": "Cápsula Común",
      "category": "capsule",
      "rarity": "common",
      "stackMax": 99,
      "value": 30,
      "description": "La cápsula estándar de Nexus. Barata y fiable con criaturas débiles.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1
      },
      "icon": "capsules/capsule_basic.png"
    },
    {
      "id": "capsule_super",
      "name": "Supercápsula",
      "category": "capsule",
      "rarity": "uncommon",
      "stackMax": 99,
      "value": 80,
      "description": "Cierre reforzado: una vez y media más efectiva que la común.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1.5
      },
      "icon": "capsules/capsule_super.png"
    },
    {
      "id": "capsule_ultra",
      "name": "Ultracápsula",
      "category": "capsule",
      "rarity": "rare",
      "stackMax": 50,
      "value": 220,
      "description": "Núcleo de ámbar y marco dorado. La mejor cápsula general; indispensable con criaturas fuertes.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 2.5
      },
      "icon": "capsules/capsule_ultra.png"
    },
    {
      "id": "capsule_natural",
      "name": "Cápsula Natural",
      "category": "capsule",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 90,
      "description": "Tejida con fibras vivas. Atrae a las criaturas de tipo Planta, Hongo y Madera.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1,
        "affinity": {
          "types": [
            "planta",
            "hongo",
            "madera"
          ],
          "multiplier": 2.2
        }
      },
      "icon": "capsules/capsule_natural.png"
    },
    {
      "id": "capsule_glacial",
      "name": "Cápsula Glacial",
      "category": "capsule",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 90,
      "description": "Siempre fría al tacto. Muy efectiva contra criaturas de tipo Hielo.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1,
        "affinity": {
          "types": [
            "hielo"
          ],
          "multiplier": 2.4
        }
      },
      "icon": "capsules/capsule_glacial.png"
    },
    {
      "id": "capsule_solar",
      "name": "Cápsula Solar",
      "category": "capsule",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 90,
      "description": "Guarda el calor del desierto. Muy efectiva contra criaturas de tipo Fuego y Luz.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1,
        "affinity": {
          "types": [
            "fuego",
            "luz"
          ],
          "multiplier": 2.4
        }
      },
      "icon": "capsules/capsule_solar.png"
    },
    {
      "id": "capsule_umbral",
      "name": "Cápsula Umbral",
      "category": "capsule",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 90,
      "description": "Oscura como una noche sin luna. Muy efectiva contra Espectros, Insectos y Duendes.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1,
        "affinity": {
          "types": [
            "espectro",
            "insecto",
            "duende"
          ],
          "multiplier": 2.2
        }
      },
      "icon": "capsules/capsule_umbral.png"
    },
    {
      "id": "capsule_terrestrial",
      "name": "Cápsula Terrestre",
      "category": "capsule",
      "rarity": "uncommon",
      "stackMax": 50,
      "value": 90,
      "description": "Pesada y rocosa. Muy efectiva contra criaturas de tipo Roca, Bestia y Anfibio.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1,
        "affinity": {
          "types": [
            "roca",
            "bestia",
            "anfibio"
          ],
          "multiplier": 2.2
        }
      },
      "icon": "capsules/capsule_terrestrial.png"
    },
    {
      "id": "capsule_stealth",
      "name": "Cápsula Sigilo",
      "category": "capsule",
      "rarity": "rare",
      "stackMax": 30,
      "value": 150,
      "description": "Silenciosa. Triplica su efectividad si la criatura todavía no te ha detectado.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1,
        "unaware": 3
      },
      "icon": "capsules/capsule_stealth.png"
    },
    {
      "id": "capsule_healing",
      "name": "Cápsula Sanadora",
      "category": "capsule",
      "rarity": "rare",
      "stackMax": 30,
      "value": 160,
      "description": "Cura por completo a la criatura que captura. Algo más efectiva que la común.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 1.3,
        "healOnCapture": true
      },
      "icon": "capsules/capsule_healing.png"
    },
    {
      "id": "capsule_nexus",
      "name": "Cápsula Nexus",
      "category": "capsule",
      "rarity": "legendary",
      "stackMax": 5,
      "value": 2000,
      "description": "Captura garantizada. Aun así, los jefes deben estar por debajo del 25 % de vida y los protectores no se pueden capturar.",
      "effect": {
        "type": "capture"
      },
      "capture": {
        "multiplier": 5,
        "guaranteed": true
      },
      "icon": "capsules/capsule_nexus.png"
    },
    {
      "id": "vigor_tonic",
      "name": "Tónico de Vigor",
      "category": "special",
      "rarity": "uncommon",
      "stackMax": 30,
      "value": 70,
      "description": "Te hace correr un 30 % más rápido durante 30 segundos.",
      "effect": {
        "type": "buff",
        "stat": "speed",
        "multiplier": 1.3,
        "duration": 30
      },
      "icon": "special/vigor_tonic.png"
    },
    {
      "id": "bark_shield",
      "name": "Escudo de Corteza",
      "category": "special",
      "rarity": "uncommon",
      "stackMax": 30,
      "value": 70,
      "description": "Una armadura de corteza viva: recibes un 35 % menos de daño durante 30 segundos.",
      "effect": {
        "type": "buff",
        "stat": "damageTaken",
        "multiplier": 0.65,
        "duration": 30
      },
      "icon": "special/bark_shield.png"
    },
    {
      "id": "return_stone",
      "name": "Piedra de Retorno",
      "category": "special",
      "rarity": "rare",
      "stackMax": 10,
      "value": 250,
      "description": "Una piedra rúnica que te lleva de vuelta a la Aldea. (El juego decide el destino: evento \"return-home\".)",
      "effect": {
        "type": "event",
        "name": "return-home",
        "message": "La piedra brilla y el mundo se desvanece…"
      },
      "icon": "special/return_stone.png"
    },
    {
      "id": "sweet_bait",
      "name": "Cebo Dulce",
      "category": "special",
      "rarity": "uncommon",
      "stackMax": 30,
      "value": 60,
      "description": "Caramelo irresistible: las cápsulas son un 50 % más efectivas durante 60 segundos.",
      "effect": {
        "type": "buff",
        "stat": "captureBonus",
        "multiplier": 1.5,
        "duration": 60
      },
      "icon": "special/sweet_bait.png"
    },
    {
      "id": "amber_resin",
      "name": "Resina de Ámbar",
      "description": "Savia endurecida, cálida y transparente. Base de las pociones mejores.",
      "category": "material",
      "rarity": "common",
      "stackMax": 99,
      "value": 15,
      "icon": "materials/amber_resin.png"
    },
    {
      "id": "eternal_wax",
      "name": "Cera Eterna",
      "description": "Cera que nunca se apaga del todo. Cae de Luminan.",
      "category": "material",
      "rarity": "uncommon",
      "stackMax": 99,
      "value": 60,
      "icon": "materials/eternal_wax.png"
    },
    {
      "id": "dry_spores",
      "name": "Esporas Secas",
      "description": "Polvo de setas. Estornuda si lo respiras.",
      "category": "material",
      "rarity": "common",
      "stackMax": 99,
      "value": 12,
      "icon": "materials/dry_spores.png"
    },
    {
      "id": "moss_fiber",
      "name": "Fibra de Musgo",
      "description": "Hebras blandas y resistentes de los musgosos.",
      "category": "material",
      "rarity": "common",
      "stackMax": 99,
      "value": 8,
      "icon": "materials/moss_fiber.png"
    },
    {
      "id": "frost_crystal",
      "name": "Cristal de Escarcha",
      "description": "Un trozo de hielo que jamás se derrite.",
      "category": "material",
      "rarity": "uncommon",
      "stackMax": 99,
      "value": 45,
      "icon": "materials/frost_crystal.png"
    },
    {
      "id": "cactus_thorn",
      "name": "Espina de Cactus",
      "description": "Larga, fina y muy puntiaguda.",
      "category": "material",
      "rarity": "common",
      "stackMax": 99,
      "value": 10,
      "icon": "materials/cactus_thorn.png"
    },
    {
      "id": "living_bark",
      "name": "Corteza Viva",
      "description": "Aún late un poquito. Cae de los golems de troncos.",
      "category": "material",
      "rarity": "common",
      "stackMax": 99,
      "value": 14,
      "icon": "materials/living_bark.png"
    },
    {
      "id": "chitin_plate",
      "name": "Placa de Quitina",
      "description": "Armadura natural de los guerreros del desierto.",
      "category": "material",
      "rarity": "uncommon",
      "stackMax": 99,
      "value": 55,
      "icon": "materials/chitin_plate.png"
    },
    {
      "id": "hedgehog_quill",
      "name": "Púa de Erizo",
      "description": "Pequeña, cuidada y sorprendentemente afilada.",
      "category": "material",
      "rarity": "common",
      "stackMax": 99,
      "value": 6,
      "icon": "materials/hedgehog_quill.png"
    },
    {
      "id": "ancient_coin",
      "name": "Moneda Antigua",
      "description": "Acuñada por una civilización que ya nadie recuerda.",
      "category": "collectible",
      "rarity": "uncommon",
      "stackMax": 99,
      "value": 100,
      "icon": "collectibles/ancient_coin.png"
    },
    {
      "id": "fossil_spiral",
      "name": "Fósil Espiral",
      "description": "Una concha enroscada hace millones de años.",
      "category": "collectible",
      "rarity": "rare",
      "stackMax": 9,
      "value": 250,
      "icon": "collectibles/fossil_spiral.png"
    },
    {
      "id": "sanctuary_seal",
      "name": "Sello del Santuario",
      "description": "Sello de cera con una vela grabada. Solo hay uno.",
      "category": "collectible",
      "rarity": "epic",
      "stackMax": 1,
      "value": 800,
      "icon": "collectibles/sanctuary_seal.png"
    },
    {
      "id": "stone_flower",
      "name": "Flor de Piedra",
      "description": "Una flor que creció sobre un golem y nunca se marchitó.",
      "category": "collectible",
      "rarity": "rare",
      "stackMax": 9,
      "value": 220,
      "icon": "collectibles/stone_flower.png"
    },
    {
      "id": "nexus_shard",
      "name": "Fragmento de Nexus",
      "description": "Un pedazo del cristal que sostiene el mundo.",
      "category": "collectible",
      "rarity": "epic",
      "stackMax": 99,
      "value": 600,
      "icon": "collectibles/nexus_shard.png"
    },
    {
      "id": "lucky_feather",
      "name": "Pluma de la Suerte",
      "description": "Dicen que da suerte. Nadie ha podido demostrar lo contrario.",
      "category": "collectible",
      "rarity": "rare",
      "stackMax": 1,
      "value": 350,
      "icon": "collectibles/lucky_feather.png"
    },
    {
      "id": "sanctuary_key",
      "name": "Llave del Santuario",
      "description": "Una llave dorada con forma de llama. Abre la puerta del Santuario.",
      "category": "quest",
      "rarity": "rare",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/sanctuary_key.png"
    },
    {
      "id": "aurelio_letter",
      "name": "Carta de Aurelio",
      "description": "Aurelio te pidió que la entregaras. Huele a leña.",
      "category": "quest",
      "rarity": "uncommon",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/aurelio_letter.png"
    },
    {
      "id": "desert_map",
      "name": "Mapa del Desierto",
      "description": "Un mapa viejo con una X marcada en rojo.",
      "category": "quest",
      "rarity": "uncommon",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/desert_map.png"
    },
    {
      "id": "core_luminan",
      "name": "Núcleo de Luminan",
      "description": "La llama condensada del jefe del Santuario.",
      "category": "quest",
      "rarity": "epic",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/core_luminan.png"
    },
    {
      "id": "core_bolso",
      "name": "Núcleo de Bolso",
      "description": "El corazón verde del jefe del Bosque.",
      "category": "quest",
      "rarity": "epic",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/core_bolso.png"
    },
    {
      "id": "core_ambar",
      "name": "Núcleo de Ámbar",
      "description": "El corazón helado de la jefa de la Zona Helada.",
      "category": "quest",
      "rarity": "epic",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/core_ambar.png"
    },
    {
      "id": "core_fenrir",
      "name": "Núcleo de Fenrir",
      "description": "El núcleo ardiente del jefe del Desierto.",
      "category": "quest",
      "rarity": "epic",
      "stackMax": 1,
      "droppable": false,
      "usable": false,
      "value": 0,
      "tags": [
        "quest"
      ],
      "icon": "quest/core_fenrir.png"
    }
  ]
};
