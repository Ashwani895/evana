const express=require('express'); const router=express.Router();
const auth=require('../middleware/auth'); const User=require('../models/User');
const EventManager=require('../models/EventManager'); const EventWork=require('../models/EventWorkModel');
const Booking=require('../models/Booking'); const Review=require('../models/Review'); const Message=require('../models/Message');
const {escapeRegex,notify,decorateManagers}=require('../utils/helpers'); const mongoose=require('mongoose');
const validId=(req,res)=>{if(mongoose.isValidObjectId(req.params.id))return true;res.status(404).json({message:'Not found'});return false;}; const {emailUser}=require('../utils/mailer');
router.use(auth,auth.adminOnly);

router.get('/stats',async(req,res)=>{
  const [users,clients,managers,pendingManagers,approvedManagers,works,pendingWorks,reviews,bookings,contactShares]=await Promise.all([
    User.countDocuments(),User.countDocuments({role:'client'}),
    EventManager.countDocuments(),EventManager.countDocuments({status:'pending'}),
    EventManager.countDocuments({approved:true}),EventWork.countDocuments(),
    EventWork.countDocuments({status:'pending'}),Review.countDocuments(),Booking.countDocuments(),Message.countDocuments({type:'contact'}),
  ]);
  const byStatus=await Booking.aggregate([{$group:{_id:'$status',count:{$sum:1}}}]);
  const bookingsByStatus={pending:0,accepted:0,declined:0,completed:0,cancelled:0};
  byStatus.forEach(s=>{bookingsByStatus[s._id]=s.count;});
  const [recentBookings,recentManagers,recentUsers]=await Promise.all([
    Booking.find().populate('clientId','name email').sort({createdAt:-1}).limit(5),
    EventManager.find().populate('userId','name email').sort({createdAt:-1}).limit(5),
    User.find().select('-password').sort({createdAt:-1}).limit(5),
  ]);
  res.json({users,clients,managers,pendingManagers,approvedManagers,works,pendingWorks,reviews,bookings,contactShares,bookingsByStatus,
    recentActivity:{
      bookings:recentBookings.map(b=>({id:b._id,eventType:b.eventType,status:b.status,clientName:b.clientId?.name||'',createdAt:b.createdAt})),
      managers:recentManagers.map(m=>({id:m._id,name:m.companyName||m.userId?.name||'',status:m.status,createdAt:m.createdAt})),
      users:recentUsers.map(u=>u.toSafeJSON()),
    }});
});

router.get('/users',async(req,res)=>{
  const {search,role}=req.query; const q={};
  if(role)q.role=role==='event_manager'?{$in:['event_manager','eventManager']}:role;
  if(search)q.$or=[{name:{$regex:escapeRegex(search),$options:'i'}},{email:{$regex:escapeRegex(search),$options:'i'}}];
  const users=await User.find(q).sort({createdAt:-1}).limit(200);
  res.json(users.map(u=>u.toSafeJSON()));
});

router.patch('/users/:id/active',async(req,res)=>{
  if(!validId(req,res))return;
  const user=await User.findById(req.params.id);
  if(!user) return res.status(404).json({message:'User not found'});
  if(String(user._id)===req.user.id) return res.status(400).json({message:'You cannot disable your own admin account'});
  if(user.role==='admin'&&req.body?.isActive===false) return res.status(400).json({message:'Admin accounts cannot be disabled'});
  // findByIdAndUpdate avoids full-document validation, which would reject
  // legacy accounts whose role predates the current enum (e.g. 'student').
  const updated=await User.findByIdAndUpdate(user._id,{isActive:req.body?.isActive!==false},{new:true});
  res.json({message:updated.isActive?'User enabled':'User disabled',user:updated.toSafeJSON()});
});

router.delete('/users/:id',async(req,res)=>{
  if(!validId(req,res))return;
  const user=await User.findById(req.params.id);
  if(!user) return res.status(404).json({message:'User not found'});
  if(String(user._id)===req.user.id) return res.status(400).json({message:'You cannot delete your own admin account'});
  if(user.role==='admin') return res.status(400).json({message:'Admin accounts cannot be deleted'});
  const manager=await EventManager.findOne({userId:user._id});
  const Conversation=require('../models/Conversation'); const Notification=require('../models/Notification');
  if(manager){
    await Promise.all([EventWork.deleteMany({managerId:manager._id}),Booking.deleteMany({managerId:manager._id}),Review.deleteMany({managerId:manager._id}),Conversation.deleteMany({managerId:manager._id})]);
    await EventManager.findByIdAndDelete(manager._id);
  }
  await Promise.all([Booking.deleteMany({clientId:user._id}),Review.deleteMany({clientId:user._id}),EventWork.deleteMany({userId:user._id}),Conversation.deleteMany({$or:[{clientId:user._id},{managerUserId:user._id}]}),Message.deleteMany({$or:[{senderId:user._id},{receiverId:user._id}]}),Notification.deleteMany({userId:user._id})]);
  await User.findByIdAndDelete(user._id);
  res.json({message:`User ${user.email} deleted`});
});

router.get('/managers',async(req,res)=>{
  const {search,status}=req.query; const q={};
  if(status)q.status=status;
  let managers=await EventManager.find(q).populate('userId','name email').sort({createdAt:-1}).limit(200);
  let data=await decorateManagers(managers,{includeEmail:true,includePhone:true});
  if(search){const s=String(search).toLowerCase();data=data.filter(m=>[m.name,m.email,m.location,(m.eventTypes||[]).join(' ')].join(' ').toLowerCase().includes(s));}
  res.json(data);
});

router.patch('/managers/:id/approval',async(req,res)=>{
  if(!validId(req,res))return;
  const action=req.body?.action;
  const map={approve:{approved:true,status:'approved'},reject:{approved:false,status:'rejected'},suspend:{approved:false,status:'suspended'}};
  if(!map[action]) return res.status(400).json({message:'Action must be approve, reject or suspend'});
  const manager=await EventManager.findByIdAndUpdate(req.params.id,map[action],{new:true}).populate('userId','name email');
  if(!manager) return res.status(404).json({message:'Event manager not found'});
  const approved=action==='approve';
  await notify(manager.userId._id,approved?'Profile approved':'Profile update',
    approved?'Your Evana event manager profile is approved and now visible to clients.':`Your Evana event manager profile has been ${map[action].status} by the admin.`,
    approved?'success':'warning','/event-manager-dashboard');
  if(approved) emailUser(manager.userId._id,'Your Evana profile is approved','Your Evana event manager profile is approved and now visible to clients.');
  const [data]=await decorateManagers([manager],{includeEmail:true,includePhone:true});
  res.json({message:`Manager ${map[action].status}`,data});
});

// Bookings double as the admin leads view.
router.get('/bookings',async(req,res)=>{
  const {status,search}=req.query; const q={};
  if(status)q.status=status;
  let bookings=await Booking.find(q).populate('clientId','name email')
    .populate({path:'managerId',populate:{path:'userId',select:'name email'}})
    .sort({createdAt:-1}).limit(300);
  let data=bookings.map(b=>{const o=b.toObject();const m=o.managerId;return {...o,
    clientName:o.clientId?.name||'',clientEmail:o.clientId?.email||'',
    managerName:m?(m.type==='company'&&m.companyName?m.companyName:(m.userId?.name||'')):'',managerEmail:m?.userId?.email||''};});
  if(search){const s=String(search).toLowerCase();data=data.filter(b=>[b.clientName,b.clientEmail,b.managerName,b.eventType,b.location].join(' ').toLowerCase().includes(s));}
  res.json(data);
});

router.get('/works',async(req,res)=>{
  const {status,search}=req.query; const q={};
  if(status)q.status=status;
  if(search)q.title={$regex:escapeRegex(search),$options:'i'};
  const works=await EventWork.find(q).populate('userId','name email').sort({createdAt:-1}).limit(200);
  res.json(works);
});
router.patch('/works/:id/status',async(req,res)=>{
  if(!validId(req,res))return;
  if(!['approved','rejected','pending'].includes(req.body?.status)) return res.status(400).json({message:'Invalid status'});
  const work=await EventWork.findByIdAndUpdate(req.params.id,{status:req.body.status},{new:true});
  if(!work) return res.status(404).json({message:'Work not found'});
  await notify(work.userId,'Portfolio work reviewed',`Your work "${work.title}" was ${req.body.status}.`,req.body.status==='approved'?'success':'warning','/event-manager-dashboard');
  res.json({message:`Work ${req.body.status}`,data:work});
});
router.delete('/works/:id',async(req,res)=>{
  if(!validId(req,res))return;
  const work=await EventWork.findByIdAndDelete(req.params.id);
  if(!work) return res.status(404).json({message:'Work not found'});
  res.json({message:'Work deleted'});
});

router.get('/reviews',async(req,res)=>{
  const reviews=await Review.find().populate('clientId','name email')
    .populate({path:'managerId',populate:{path:'userId',select:'name'}}).sort({createdAt:-1}).limit(200);
  res.json(reviews.map(r=>{const o=r.toObject();return {...o,clientName:o.clientId?.name||'',managerName:o.managerId?.companyName||o.managerId?.userId?.name||''};}));
});
router.delete('/reviews/:id',async(req,res)=>{
  if(!validId(req,res))return;
  const review=await Review.findByIdAndDelete(req.params.id);
  if(!review) return res.status(404).json({message:'Review not found'});
  res.json({message:'Review deleted'});
});

// Every contact card shared in chat, so admin can see who exchanged contacts.
router.get('/contact-shares',async(req,res)=>{
  const shares=await Message.find({type:'contact'})
    .populate('senderId','name email role').populate('receiverId','name email role')
    .sort({createdAt:-1}).limit(300);
  const party=u=>u?{id:u._id,name:u.name,email:u.email,role:u.role==='eventManager'?'event_manager':u.role}:null;
  res.json(shares.map(m=>({id:m._id,conversationId:m.conversationId,contact:m.contact,
    sender:party(m.senderId),receiver:party(m.receiverId),createdAt:m.createdAt})));
});

// Demo data management (admin only). Actions:
//  seed  -> add 5 demo clients + 6 approved demo organizers (idempotent)
//  reset -> delete ALL non-admin users/data, then seed demo data
//  clear -> delete only demo (@evana.local) accounts and their data
router.post('/demo-data',async(req,res)=>{
  const {wipeAllNonAdmin,clearDemo,seedDemo}=require('../utils/demoData');
  const action=req.body?.action;
  try{
    if(action==='seed') return res.json({message:'Demo data seeded',seeded:await seedDemo()});
    if(action==='clear') return res.json({message:'Demo data removed',deleted:await clearDemo()});
    if(action==='reset'){
      if(req.body?.confirm!=='DELETE') return res.status(400).json({message:'Send confirm:"DELETE" to reset all non-admin data'});
      const deleted=await wipeAllNonAdmin();
      return res.json({message:'All non-admin data deleted and demo data seeded',deleted,seeded:await seedDemo()});
    }
    return res.status(400).json({message:'Action must be seed, reset or clear'});
  }catch(e){console.error(e);return res.status(500).json({message:e.message});}
});

module.exports=router;
