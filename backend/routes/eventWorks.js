const express=require('express'); const router=express.Router();
const auth=require('../middleware/auth'); const EventWork=require('../models/EventWorkModel');
const EventManager=require('../models/EventManager'); const {toArray}=require('../utils/helpers');
const CATEGORIES=['photography','catering','decoration','entertainment','venue','other'];

async function myManager(req,res){
  const m=await EventManager.findOne({userId:req.user.id});
  if(!m){res.status(403).json({message:'Register as an event manager first'});return null;}
  return m;
}
router.get('/manager/:managerId',async(req,res)=>{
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
    const work=await EventWork.create({userId:req.user.id,managerId:manager._id,category,title,description:description||'',images:toArray(images),tags:toArray(tags),status:'pending'});
    res.status(201).json({message:'Work added successfully. It will appear publicly after admin approval.',data:work});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});
router.put('/:id',auth,async(req,res)=>{
  try{
    const work=await EventWork.findOne({_id:req.params.id,userId:req.user.id});
    if(!work) return res.status(404).json({message:'Work not found'});
    const {category,title,description,images,tags}=req.body||{};
    if(category&&!CATEGORIES.includes(category)) return res.status(400).json({message:'Invalid category'});
    if(category)work.category=category; if(title)work.title=title;
    if(description!==undefined)work.description=description;
    if(images!==undefined)work.images=toArray(images);
    if(tags!==undefined)work.tags=toArray(tags);
    work.status='pending'; // edited work goes back for review
    await work.save(); res.json({message:'Work updated and sent for review',data:work});
  }catch(e){console.error(e);res.status(500).json({message:'Server error'});}
});
router.delete('/:id',auth,async(req,res)=>{
  const work=await EventWork.findOneAndDelete({_id:req.params.id,userId:req.user.id});
  if(!work) return res.status(404).json({message:'Work not found'});
  res.json({message:'Work deleted'});
});
module.exports=router;
