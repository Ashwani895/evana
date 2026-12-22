const express=require('express'); const router=express.Router(); const mongoose=require('mongoose');
const EventManager=require('../models/EventManager'); const EventWork=require('../models/EventWorkModel');
const Review=require('../models/Review'); const User=require('../models/User');
const auth=require('../middleware/auth'); const {escapeRegex,toArray,decorateManagers,notify}=require('../utils/helpers');

function profileFields(body){
  return {
    type:body.type, bio:body.bio||'', experience:body.experience||'',
    services:toArray(body.services), eventTypes:toArray(body.eventTypes),
    location:body.location||'', phone:body.phone||'', website:body.website||'',
    socialMedia:{instagram:body.socialMedia?.instagram||'',facebook:body.socialMedia?.facebook||'',linkedin:body.socialMedia?.linkedin||''},
    companyName:body.type==='company'?body.companyName:undefined,
    officeAddress:body.type==='company'?body.officeAddress:undefined,
  };
}
function validate(body){
  if(!['individual','company'].includes(body.type)) return "Type must be 'individual' or 'company'";
  if(!body.location||!String(body.location).trim()) return 'Location (city) is required';
  if(body.type==='company'&&(!body.companyName||!body.officeAddress)) return 'Company name and office address are required for company type';
  return null;
}

router.post('/register',auth,async(req,res)=>{
  try{
    if(req.user.role==='admin') return res.status(400).json({message:'Admin accounts cannot register as event managers'});
    const err=validate(req.body||{}); if(err) return res.status(400).json({message:err});
    if(await EventManager.findOne({userId:req.user.id})) return res.status(400).json({message:'Already registered as Event Manager'});
    const manager=await EventManager.create({userId:req.user.id,...profileFields(req.body),approved:false,status:'pending'});
    await User.findByIdAndUpdate(req.user.id,{role:'event_manager'});
    // Let admins know a profile is waiting (best effort).
    const admins=await User.find({role:'admin'}).select('_id');
    await Promise.all(admins.map(a=>notify(a._id,'New event manager pending approval',`${req.user.name} registered as an event manager and is awaiting approval.`,'info','/admin')));
    const [data]=await decorateManagers([await EventManager.findById(manager._id).populate('userId','name email')]);
    return res.status(201).json({message:'Event Manager registration submitted. Your profile will be visible after admin approval.',data,role:'event_manager'});
  }catch(e){console.error(e);return res.status(500).json({message:'Server error'});}
});

router.get('/status',auth,async(req,res)=>{
  const m=await EventManager.findOne({userId:req.user.id});
  res.json({registered:!!m,approved:!!m?.approved,status:m?.status||null,managerId:m?._id||null,role:req.user.role});
});

router.get('/me',auth,async(req,res)=>{
  const m=await EventManager.findOne({userId:req.user.id}).populate('userId','name email');
  if(!m) return res.status(404).json({message:'Event manager profile not found'});
  const [data]=await decorateManagers([m]); res.json(data);
});

router.put('/me',auth,async(req,res)=>{
  try{
    const m=await EventManager.findOne({userId:req.user.id});
    if(!m) return res.status(404).json({message:'Event manager profile not found'});
    const merged={...m.toObject(),...req.body};
    const err=validate(merged); if(err) return res.status(400).json({message:err});
    Object.assign(m,profileFields(merged)); await m.save();
    const [data]=await decorateManagers([await EventManager.findById(m._id).populate('userId','name email')]);
    res.json({message:'Profile updated',data});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});

// Public discovery: approved managers only.
router.get('/',async(req,res)=>{
  try{
    const {purpose,eventType,location,search}=req.query;
    const query={approved:true,status:'approved'};
    const type=eventType||purpose;
    if(type) query.eventTypes={$regex:new RegExp('^'+escapeRegex(type)+'$','i')};
    if(location) query.location={$regex:new RegExp(escapeRegex(location),'i')};
    let managers=await EventManager.find(query).populate('userId','name email').sort({createdAt:-1});
    let data=await decorateManagers(managers);
    if(search){
      const s=String(search).toLowerCase();
      data=data.filter(m=>[m.name,m.bio,m.location,(m.services||[]).join(' '),(m.eventTypes||[]).join(' ')].join(' ').toLowerCase().includes(s));
    }
    res.json(data);
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});

router.get('/:id',async(req,res)=>{
  try{
    if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Event manager not found'});
    const m=await EventManager.findOne({_id:req.params.id,approved:true,status:'approved'}).populate('userId','name email');
    if(!m) return res.status(404).json({message:'Event manager not found'});
    const [manager]=await decorateManagers([m]);
    const works=await EventWork.find({managerId:m._id,status:'approved'}).sort({createdAt:-1});
    const reviews=await Review.find({managerId:m._id}).populate('clientId','name').sort({createdAt:-1});
    res.json({manager,works,reviews:reviews.map(r=>({id:r._id,rating:r.rating,comment:r.comment,clientName:r.clientId?.name||'Client',createdAt:r.createdAt}))});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});

module.exports=router;
