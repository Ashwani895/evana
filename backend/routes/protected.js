const express=require('express'); const router=express.Router(); const auth=require('../middleware/auth');
const EventManager=require('../models/EventManager');
router.get('/profile',auth,async(req,res)=>{
  const manager=await EventManager.findOne({userId:req.user.id});
  res.json({user:req.user, manager: manager||null, isEventManager: !!manager});
});
module.exports=router;
