/**
 * Seed demo data for Evana. Run against YOUR database only:
 *   cd backend && npm run seed
 * Uses MONGO_URI from backend/.env. Admin credentials come from
 * ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME (demo defaults below — change them).
 * Idempotent: re-running updates the same demo records instead of duplicating them.
 */
const mongoose=require('mongoose'); const bcrypt=require('bcryptjs'); const dotenv=require('dotenv');
dotenv.config();
const User=require('./models/User'); const EventManager=require('./models/EventManager');
const EventWork=require('./models/EventWorkModel'); const Booking=require('./models/Booking');
const Notification=require('./models/Notification');

async function upsertUser({name,email,password,role}){
  const hashed=await bcrypt.hash(password,await bcrypt.genSalt(10));
  return User.findOneAndUpdate({email:email.toLowerCase()},
    {$set:{name,password:hashed,role,isActive:true}},{upsert:true,new:true,setDefaultsOnInsert:true});
}

async function main(){
  if(!process.env.MONGO_URI) throw new Error('MONGO_URI is not set (see backend/.env.example)');
  await mongoose.connect(process.env.MONGO_URI);

  const admin=await upsertUser({
    name:process.env.ADMIN_NAME||'Evana Admin',
    email:process.env.ADMIN_EMAIL||'admin@evana.local',
    password:process.env.ADMIN_PASSWORD||'Admin@123',
    role:'admin',
  });
  const client=await upsertUser({name:'Demo Client',email:'client@evana.local',password:'Client@123',role:'client'});

  const demos=[
    {name:'Dream Events',email:'dream@evana.local',type:'company',companyName:'Dream Events',officeAddress:'MG Road, Bengaluru',
     location:'Bengaluru',eventTypes:['Weddings','Birthday Parties'],services:['Decoration','Catering','Photography'],
     experience:'8 years',bio:'Full-service wedding and celebration planners.',phone:'+91 90000 00001',
     work:{category:'decoration',title:'Royal Wedding Stage',description:'A floral royal-themed wedding stage setup.',tags:['wedding','floral'],
       images:['https://images.unsplash.com/photo-1511578314322-379afb476865']}},
    {name:'Meera Patel',email:'meera@evana.local',type:'individual',location:'Mumbai',
     eventTypes:['Corporate Events','Conferences'],services:['Catering','Venue Management'],
     experience:'6 years',bio:'Corporate events and conferences, end to end.',phone:'+91 90000 00002',
     work:{category:'catering',title:'Corporate Gala Dinner',description:'500-guest corporate gala catering.',tags:['corporate'],
       images:['https://images.unsplash.com/photo-1531058020387-3be344556be6']}},
    {name:'Karan Singh',email:'karan@evana.local',type:'individual',location:'Delhi',
     eventTypes:['Concerts','Exhibitions'],services:['Stage Setup','Live Music','Photography'],
     experience:'5 years',bio:'Concerts, exhibitions and live shows.',phone:'+91 90000 00003',
     work:{category:'entertainment',title:'Open-Air Concert',description:'Stage, sound and lighting for a 2,000-person concert.',tags:['concert'],
       images:['https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b']}},
  ];

  const managers=[];
  for(const d of demos){
    const user=await upsertUser({name:d.name,email:d.email,password:'Manager@123',role:'event_manager'});
    const manager=await EventManager.findOneAndUpdate({userId:user._id},
      {$set:{type:d.type,bio:d.bio,experience:d.experience,services:d.services,eventTypes:d.eventTypes,
        location:d.location,phone:d.phone,companyName:d.companyName,officeAddress:d.officeAddress,
        approved:true,status:'approved'}},
      {upsert:true,new:true,setDefaultsOnInsert:true});
    managers.push(manager);
    await EventWork.findOneAndUpdate({userId:user._id,title:d.work.title},
      {$set:{...d.work,managerId:manager._id,status:'approved'}},
      {upsert:true,new:true,setDefaultsOnInsert:true});
  }

  const eventDate=new Date(Date.now()+30*24*60*60*1000);
  let booking=await Booking.findOne({clientId:client._id,managerId:managers[0]._id,eventType:'Weddings'});
  if(!booking){
    booking=await Booking.create({clientId:client._id,managerId:managers[0]._id,managerUserId:managers[0].userId,
      eventType:'Weddings',eventDate,location:'Bengaluru',budget:250000,
      details:'Demo hire request: wedding for 300 guests.',status:'pending',
      statusHistory:[{status:'pending',by:client._id}]});
    await Notification.create({userId:managers[0].userId,title:'New hire request',
      message:'Demo Client sent you a hire request for Weddings.',type:'info',link:'/event-manager-dashboard'});
  }

  console.log('Seed complete.');
  console.log(`Admin:   ${admin.email} / ${process.env.ADMIN_PASSWORD||'Admin@123'}  (change this password)`);
  console.log('Client:  client@evana.local / Client@123');
  console.log('Managers: dream@evana.local, meera@evana.local, karan@evana.local / Manager@123');
  await mongoose.disconnect();
}
main().catch(async(err)=>{console.error(err.message);await mongoose.disconnect().catch(()=>{});process.exit(1);});
