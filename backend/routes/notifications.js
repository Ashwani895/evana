const express=require('express'); const router=express.Router();
const auth=require('../middleware/auth'); const Notification=require('../models/Notification'); const mongoose=require('mongoose');
router.use(auth);
router.get('/',async(req,res)=>{
  const items=await Notification.find({userId:req.user.id}).sort({createdAt:-1}).limit(100);
  res.json({notifications:items,unreadCount:await Notification.countDocuments({userId:req.user.id,read:false})});
});
router.patch('/read-all',async(req,res)=>{
  await Notification.updateMany({userId:req.user.id,read:false},{read:true});
  res.json({message:'All notifications marked as read'});
});
router.patch('/:id/read',async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Notification not found'});
  const n=await Notification.findOneAndUpdate({_id:req.params.id,userId:req.user.id},{read:true},{new:true});
  if(!n) return res.status(404).json({message:'Notification not found'});
  res.json(n);
});
router.delete('/',async(req,res)=>{
  await Notification.deleteMany({userId:req.user.id}); res.json({message:'Notifications cleared'});
});
router.delete('/:id',async(req,res)=>{
  if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({message:'Notification not found'});
  const n=await Notification.findOneAndDelete({_id:req.params.id,userId:req.user.id});
  if(!n) return res.status(404).json({message:'Notification not found'});
  res.json({message:'Notification deleted'});
});
module.exports=router;
