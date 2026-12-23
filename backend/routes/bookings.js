const express=require('express'); const router=express.Router(); const mongoose=require('mongoose');
const auth=require('../middleware/auth'); const Booking=require('../models/Booking');
const EventManager=require('../models/EventManager'); const Review=require('../models/Review');
const {notify}=require('../utils/helpers'); const {emailUser}=require('../utils/mailer');

// Manager phone/email stay hidden even from booking participants: contact
// exchange goes through chat contact-share, which admin tracks.
const populate=(q)=>q.populate('clientId','name email').populate({path:'managerId',select:'type companyName location userId',populate:{path:'userId',select:'name'}});
function shape(b){
  const o=b.toObject?b.toObject():b;
  const m=o.managerId&&typeof o.managerId==='object'?o.managerId:null;
  return {...o,
    clientName:o.clientId?.name||'', clientEmail:o.clientId?.email||'',
    managerName:m?(m.type==='company'&&m.companyName?m.companyName:(m.userId?.name||'Event Manager')):'',
    managerLocation:m?.location||''};
}

router.post('/',auth,async(req,res)=>{
  try{
    const {eventManagerId,managerId,eventType,purpose,eventDate,date,location,budget,details,message}=req.body||{};
    const targetId=managerId||eventManagerId;
    const type=eventType||purpose; const when=eventDate||date;
    if(!targetId||!type||!when||!location) return res.status(400).json({message:'Event manager, event type, event date and location are required'});
    if(!mongoose.isValidObjectId(targetId)) return res.status(404).json({message:'Event manager not found'});
    const manager=await EventManager.findOne({_id:targetId,approved:true,status:'approved'});
    if(!manager) return res.status(404).json({message:'Event manager not found or not approved yet'});
    if(String(manager.userId)===req.user.id) return res.status(400).json({message:'You cannot hire yourself'});
    const parsedDate=new Date(when);
    if(Number.isNaN(parsedDate.getTime())) return res.status(400).json({message:'Please provide a valid event date'});
    if(parsedDate<new Date(new Date().toDateString())) return res.status(400).json({message:'Event date cannot be in the past'});
    const EVENT_TYPES=['Weddings','Corporate Events','Birthday Parties','Concerts','Exhibitions','Conferences','Private Parties','Trade Shows','Seminars','Festivals'];
    if(!EVENT_TYPES.includes(type)) return res.status(400).json({message:'Please select a valid event type'});
    if(String(location).trim().length>120) return res.status(400).json({message:'Location is too long'});
    if(String(details||message||'').length>2000) return res.status(400).json({message:'Details must be 2000 characters or less'});
    if(parsedDate>new Date(Date.now()+5*365*864e5)) return res.status(400).json({message:'Event date is too far in the future'});
    const parsedBudget=budget===undefined||budget==='' ? undefined : Number(budget);
    if(parsedBudget!==undefined&&(Number.isNaN(parsedBudget)||parsedBudget<0||parsedBudget>100000000)) return res.status(400).json({message:'Budget must be a valid amount'});
    const duplicate=await Booking.findOne({clientId:req.user.id,managerId:manager._id,eventDate:parsedDate,status:{$in:['pending','accepted']}});
    if(duplicate) return res.status(409).json({message:'You already have an active request with this manager for that date'});
    const booking=await Booking.create({clientId:req.user.id,managerId:manager._id,managerUserId:manager.userId,eventType:type,eventDate:parsedDate,location,budget:parsedBudget,details:details||message||'',status:'pending',statusHistory:[{status:'pending',by:req.user.id}]});
    await notify(manager.userId,'New hire request',`${req.user.name} sent you a hire request for ${type} on ${parsedDate.toDateString()} in ${location}.`,'info','/event-manager-dashboard');
    emailUser(manager.userId,'New hire request on Evana',`${req.user.name} sent you a hire request for ${type} on ${parsedDate.toDateString()} in ${location}. Open your Evana manager dashboard to accept or decline.`);
    const full=await populate(Booking.findById(booking._id));
    res.status(201).json({message:'Hire request sent successfully',data:shape(full)});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});

router.get('/mine',auth,async(req,res)=>{
  const bookings=await populate(Booking.find({clientId:req.user.id}).sort({createdAt:-1}));
  const reviews=await Review.find({clientId:req.user.id}).select('bookingId rating comment');
  const byBooking=new Map(reviews.map(r=>[String(r.bookingId),r]));
  res.json(bookings.map(b=>({...shape(b),review:byBooking.get(String(b._id))||null})));
});

router.get('/incoming',auth,async(req,res)=>{
  const manager=await EventManager.findOne({userId:req.user.id});
  if(!manager&&req.user.role!=='admin') return res.status(403).json({message:'Register as an event manager first'});
  const query=req.user.role==='admin'?{}:{managerUserId:req.user.id};
  const bookings=await populate(Booking.find(query).sort({createdAt:-1}));
  res.json(bookings.map(shape));
});

router.patch('/:id/status',auth,async(req,res)=>{
  try{
    if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Booking not found'});
    const {status}=req.body||{};
    if(!['accepted','declined','completed','cancelled'].includes(status)) return res.status(400).json({message:'Invalid status'});
    const booking=await Booking.findById(req.params.id);
    if(!booking) return res.status(404).json({message:'Booking not found'});
    const isClient=String(booking.clientId)===req.user.id;
    const isManager=String(booking.managerUserId)===req.user.id;
    const allowed={
      accepted:isManager&&booking.status==='pending',
      declined:isManager&&booking.status==='pending',
      completed:isManager&&booking.status==='accepted',
      cancelled:isClient&&['pending','accepted'].includes(booking.status),
    };
    if(!allowed[status]) return res.status(403).json({message:`This booking cannot be moved to "${status}" by you from "${booking.status}"`});
    if(status==='completed'&&new Date(booking.eventDate)>new Date(new Date().toDateString()).getTime()+864e5-1) return res.status(400).json({message:'A booking can be marked completed on or after the event date'});
    booking.status=status; booking.statusHistory.push({status,by:req.user.id}); await booking.save();
    const recipient=isManager?booking.clientId:booking.managerUserId;
    const link=isManager?'/dashboard':'/event-manager-dashboard';
    const titles={accepted:'Hire request accepted',declined:'Hire request declined',completed:'Booking completed',cancelled:'Booking cancelled'};
    const type=status==='declined'||status==='cancelled'?'warning':'success';
    await notify(recipient,titles[status],`Your ${booking.eventType} booking on ${new Date(booking.eventDate).toDateString()} is now ${status}.`,type,link);
    if(['accepted','declined','completed'].includes(status)) emailUser(recipient,titles[status]+' — Evana',`Your ${booking.eventType} booking on ${new Date(booking.eventDate).toDateString()} is now ${status}.`);
    const full=await populate(Booking.findById(booking._id));
    res.json({message:`Booking ${status}`,data:shape(full)});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});

router.post('/:id/review',auth,async(req,res)=>{
  try{
    if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Booking not found'});
    const {rating,comment}=req.body||{};
    const value=Number(rating);
    if(!Number.isInteger(value)||value<1||value>5) return res.status(400).json({message:'Rating must be a whole number between 1 and 5'});
    if(String(comment||'').length>1000) return res.status(400).json({message:'Review comment must be 1000 characters or less'});
    const booking=await Booking.findById(req.params.id);
    if(!booking) return res.status(404).json({message:'Booking not found'});
    if(String(booking.clientId)!==req.user.id) return res.status(403).json({message:'Only the client can review this booking'});
    if(booking.status!=='completed') return res.status(400).json({message:'You can review a booking after it is completed'});
    if(await Review.findOne({bookingId:booking._id})) return res.status(409).json({message:'You have already reviewed this booking'});
    const review=await Review.create({bookingId:booking._id,clientId:req.user.id,managerId:booking.managerId,rating:value,comment:comment||''});
    await notify(booking.managerUserId,'New review',`${req.user.name} rated your ${booking.eventType} work ${value}/5.`,'success','/event-manager-dashboard');
    res.status(201).json({message:'Review submitted',data:review});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});

module.exports=router;
