const HttpError = require('../utils/http-error');

async function getCreature(name) {
  const normalized = String(name || '').trim().toLowerCase();

  if (!/^[a-z0-9-]{1,40}$/.test(normalized)) 
    throw new HttpError(400, 'Nombre de criatura no válido.');
  let response;

  try {
    response = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(normalized)}`, 
                            { signal: AbortSignal.timeout(8000) });
  } catch (error) {
    throw new HttpError(503, 'El servicio externo de criaturas no está disponible.');
  }

  if (!response.ok) throw new HttpError(
    response.status === 404 ? 404 : 502, 
    response.status === 404 ? 'La criatura no existe en el catálogo externo.' : 'Error al consultar el servicio externo.');
  
  const data = await response.json();
  const stats = Object.fromEntries(data.stats.map(s => [s.stat.name, s.base_stat]));
  
  return {
    source: 'PokeAPI', externalId: data.id, name: data.name,
    types: data.types.map(t => t.type.name),
    baseStats: { health: stats.hp, attack: stats.attack, 
                  defense: stats.defense, 
                  specialAttack: stats['special-attack'], 
                  specialDefense: stats['special-defense'], 
                  speed: stats.speed },

    image: data.sprites?.front_default || null
  };
}

module.exports = { getCreature };
