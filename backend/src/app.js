const express=require('express');
const cors=require('cors');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit');
const swaggerUi=require('swagger-ui-express');
const swaggerSpec=require('./config/swagger');
const routes=require('./routes');
const {notFound,errorHandler}=require('./middlewares/error.middleware');
const requestLogger=require('./middlewares/request-logger.middleware');

const app=express();

app.disable('x-powered-by');
app.use(requestLogger);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({origin:process.env.FRONTEND_URL||'http://localhost:5173',
                methods:['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
                allowedHeaders:['Content-Type','Authorization']}));

app.use(express.json({limit:'1mb'}));
// El motor Canvas envía un POST /players/me/move por cada casilla recorrida, así que
// ese endpoint tiene su propio límite (por minuto) y no consume el límite general.
const isMoveRequest = req => req.method === 'POST' && req.path === '/players/me/move';
app.use('/api',
    rateLimit({windowMs:15*60*1000,limit:300,
        standardHeaders:true,legacyHeaders:false,
        skip:isMoveRequest}));
app.use('/api/players/me/move',
    rateLimit({windowMs:60*1000,limit:Number(process.env.MOVE_RATE_LIMIT)||600,
        standardHeaders:true,legacyHeaders:false}));

app.get('/',(req,res)=>res.json({
    name:'Nexus',docs:'/api-docs',
    health:'/api/health'}));
    
app.use('/api-docs',swaggerUi.serve,swaggerUi.setup(swaggerSpec));

app.use('/api',routes);

app.use(notFound);

app.use(errorHandler);module.exports=app;
