const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, Player, GameMap, PlayerMap, PlayerCreature, CreatureSpecies, Inventory, Item, EventLog } = require('../models');
const HttpError = require('../utils/http-error');
async function register({email,password,name,skin}) {
  if (!email || !password || !name) throw new HttpError(400,'Email, contraseña y nombre de jugador son obligatorios.');
  if (password.length < 8) throw new HttpError(400,'La contraseña debe tener al menos 8 caracteres.');
  if (!/^[a-zA-Z0-9 _-]{3,40}$/.test(name)) throw new HttpError(400,'El nombre debe tener entre 3 y 40 caracteres y solo puede contener letras, números, espacios, guiones o guiones bajos.');
  const hash = await bcrypt.hash(password, Number(process.env.BCRYPT_ROUNDS)||12);
  return require('../config/database').transaction(async t => {
    const user = await User.create({email:email.toLowerCase().trim(),passwordHash:hash},{transaction:t});
    const map = await GameMap.findByPk('map01',{transaction:t});
    if (!map) throw new HttpError(503,'No existen mapas iniciales. Ejecuta npm run db:seed.');
    const start = map.playerStart || {tileX:2,tileY:5};
    const player = await Player.create({userId:user.id,name,skin:skin||'hero0',currentMapId:map.id,tileX:start.tileX,tileY:start.tileY},{transaction:t});
    await PlayerMap.create({playerId:player.id,mapId:map.id},{transaction:t});
    const starter = await CreatureSpecies.findOne({where:{name:'Lumino'},transaction:t});
    if (starter) await PlayerCreature.create({playerId:player.id,speciesId:starter.id,nickname:null,level:1,health:starter.baseHealth,maxHealth:starter.baseHealth,attack:starter.baseAttack,defense:starter.baseDefense,inSquad:true},{transaction:t});
    const orb=await Item.findOne({where:{code:'capture_orb'},transaction:t}); const potion=await Item.findOne({where:{code:'potion'},transaction:t});
    if(orb) await Inventory.create({playerId:player.id,itemId:orb.id,quantity:5},{transaction:t});
    if(potion) await Inventory.create({playerId:player.id,itemId:potion.id,quantity:3},{transaction:t});
    await EventLog.create({playerId:player.id,type:'registration',message:'Comenzaste tu aventura en Pueblo Inicial.'},{transaction:t});
    const token=jwt.sign({sub:user.id},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'1d'});
    return {token,user:{id:user.id,email:user.email},player:{id:player.id,name:player.name}};
  });
}
async function login({email,password}) {
  const user=await User.findOne({where:{email:(email||'').toLowerCase().trim()}});
  if(!user || !user.active || !(await bcrypt.compare(password||'',user.passwordHash))) throw new HttpError(401,'Correo o contraseña incorrectos.');
  const token=jwt.sign({sub:user.id},process.env.JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||'1d'});
  return {token,user:{id:user.id,email:user.email}};
}
module.exports={register,login};
