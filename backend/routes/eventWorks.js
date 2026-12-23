const express=require('express'); const router=express.Router();
const auth=require('../middleware/auth'); const EventWork=require('../models/EventWorkModel');
const EventManager=require('../models/EventManager'); const {toArray,escapeRegex}=require('../utils/helpers'); const mongoose=require('mongoose');
const CATEGORIES=['photography','catering','decoration','entertainment','venue','other'];

function validateWork({title,description,images,tags}){
  if(String(title||'').trim().length>120) return 'Title must be 120 characters or less';
  if(String(description||'').length>2000) return 'Description must be 2000 characters or less';
  const imgs=toArray(images);
  if(imgs.length>10) return 'Add at most 10 image URLs';
  if(imgs.some(u=>!/^https?:\/\/[^\s]+$/i.test(u))) return 'Image URLs must start with http:// or https://';
  if(toArray(tags).length>10) return 'Add at most 10 tags';
  return null;
}
async function myManager(req,res){
  const m=await EventManager.findOne({userId:req.user.id});
  if(!m){res.status(403).json({message:'Register as an event manager first'});return null;}
  return m;
}
// Public portfolio content, optionally filtered to managers in a city.
router.get('/public',async(req,res)=>{
  try{
    const {location}=req.query;
    let works=await EventWork.find({status:'approved'})
      .populate({path:'managerId',select:'type companyName location approved status',populate:{path:'userId',select:'name'}})
      .sort({createdAt:-1}).limit(60);
    works=works.filter(w=>w.managerId&&w.managerId.approved&&w.managerId.status==='approved');
    if(location){
      const re=new RegExp(escapeRegex(location),'i');
      works=works.filter(w=>re.test(w.managerId.location||''));
    }
    res.json(works.map(w=>{const o=w.toObject();const m=o.managerId;return {...o,
      managerName:m.type==='company'&&m.companyName?m.companyName:(m.userId?.name||'Event Manager'),
      managerLocation:m.location||''};}));
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});
router.get('/manager/:managerId',async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.managerId)) return res.json([]);
  const works=await EventWork.find({managerId:req.params.managerId,status:'approved'}).sort({createdAt:-1});
  res.json(works);
});
router.get('/',auth,async(req,res)=>{
  const works=await EventWork.find({userId:req.user.id}).sort({createdAt:-1}); res.json(works);
});
router.post('/',auth,async(req,res)=>{
  try{
    const manager=await myManager(req,res); if(!manager) return;
    const {category,title,description,images,tags}=req.body||{};
    if(!title||!CATEGORIES.includes(category)) return res.status(400).json({message:'A title and a valid category are required'});
    const workError=validateWork({title,description,images,tags}); if(workError) return res.status(400).json({message:workError});
    const work=await EventWork.create({userId:req.user.id,managerId:manager._id,category,title,description:description||'',images:toArray(images),tags:toArray(tags),status:'pending'});
    res.status(201).json({message:'Work added successfully. It will appear publicly after admin approval.',data:work});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});
router.put('/:id',auth,async(req,res)=>{
  try{
    if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Work not found'});
    const work=await EventWork.findOne({_id:req.params.id,userId:req.user.id});
    if(!work) return res.status(404).json({message:'Work not found'});
    const {category,title,description,images,tags}=req.body||{};
    if(category&&!CATEGORIES.includes(category)) return res.status(400).json({message:'Invalid category'});
    const workError=validateWork({title:title??work.title,description:description??work.description,images:images??work.images,tags:tags??work.tags});
    if(workError) return res.status(400).json({message:workError});
    if(category)work.category=category; if(title)work.title=title;
    if(description!==undefined)work.description=description;
    if(images!==undefined)work.images=toArray(images);
    if(tags!==undefined)work.tags=toArray(tags);
    work.status='pending'; // edited work goes back for review
    await work.save(); res.json({message:'Work updated and sent for review',data:work});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});
router.delete('/:id',auth,async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Work not found'});
  const work=await EventWork.findOneAndDelete({_id:req.params.id,userId:req.user.id});
  if(!work) return res.status(404).json({message:'Work not found'});
  res.json({message:'Work deleted'});
});
module.exports=router;
