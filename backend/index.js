const express=require('express'); const mongoose=require('mongoose'); const cors=require('cors'); const dotenv=require('dotenv');
const helmet=require('helmet'); const rateLimit=require('express-rate-limit');
if (process.env.NODE_ENV !== 'test') dotenv.config();
const app=express();
app.set('trust proxy',1); // behind Render/Vercel proxy: real client IP for rate limiting
const origins=(process.env.CLIENT_URL||'').split(',').map(s=>s.trim()).filter(Boolean);
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors(origins.length?{origin:origins}:undefined));
if(process.env.NODE_ENV!=='test'){
  app.use('/api',rateLimit({windowMs:15*60*1000,limit:300,standardHeaders:true,legacyHeaders:false,message:{message:'Too many requests, please try again later.'}}));
  app.use(['/api/auth/login','/api/auth/register','/api/auth/forgot-password','/api/auth/reset-password'],
    rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:true,legacyHeaders:false,message:{message:'Too many attempts, please try again in 15 minutes.'}}));
}
app.use(express.json({limit:'1mb'}));

app.get('/',(req,res)=>res.json({message:'Evana backend is working'}));
app.get('/api/health',(req,res)=>res.json({ok:true,db:mongoose.connection.readyState===1?'connected':'not-connected',uptimeSeconds:Math.round(process.uptime()),version:require('./package.json').version}));
app.use('/api/auth',require('./routes/auth'));
app.use('/api/user',require('./routes/protected'));
app.use('/api/event-manager',require('./routes/eventManager'));
app.use('/api/eventworks',require('./routes/eventWorks'));
app.use('/api/bookings',require('./routes/bookings'));
app.use('/api/hire-request',require('./routes/bookings')); // compatibility alias
app.use('/api/notifications',require('./routes/notifications'));
app.use('/api/chat',require('./routes/chat'));
app.use('/api/admin',require('./routes/admin'));
app.use((req,res)=>res.status(404).json({message:'Route not found'}));
// eslint-disable-next-line no-unused-vars
app.use((err,req,res,next)=>{console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${err.status||500}:`,err);res.status(err.status||500).json({message:err.message||'Server error'});});

process.on('unhandledRejection',(reason)=>{console.error(`[${new Date().toISOString()}] Unhandled rejection:`,reason);});
process.on('uncaughtException',(err)=>{console.error(`[${new Date().toISOString()}] Uncaught exception:`,err);});

if(require.main===module){
  const PORT=process.env.PORT||5001;
  if(!process.env.MONGO_URI){console.error('MONGO_URI is not set. Copy backend/.env.example to backend/.env and fill it in.');process.exit(1);}
  if(!process.env.JWT_SECRET){console.error('JWT_SECRET is not set. Copy backend/.env.example to backend/.env and fill it in.');process.exit(1);}
  mongoose.connect(process.env.MONGO_URI)
    .then(async()=>{
      console.log('Connected to MongoDB');
      // Optional admin bootstrap: set ADMIN_EMAIL + ADMIN_PASSWORD in the
      // environment to create/update the admin account on startup. This is
      // how the first admin is created on hosts without shell access.
      if(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD){
        try{
          const bcrypt=require('bcryptjs'); const User=require('./models/User');
          const email=process.env.ADMIN_EMAIL.toLowerCase();
          const hashed=await bcrypt.hash(process.env.ADMIN_PASSWORD,await bcrypt.genSalt(10));
          await User.findOneAndUpdate({email},
            {$set:{name:process.env.ADMIN_NAME||'Evana Admin',password:hashed,role:'admin',isActive:true}},
            {upsert:true,new:true,setDefaultsOnInsert:true});
          console.log(`Admin account ready for ${email}`);
        }catch(e){console.error('Admin bootstrap failed:',e.message);}
      }
      app.listen(PORT,()=>console.log(`Server running on port ${PORT}`));
    })
    .catch((err)=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});
}
module.exports=app;
