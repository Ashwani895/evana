const jwt = require('jsonwebtoken');
const User = require('../models/User');
async function auth(req,res,next){
  const h=req.header('Authorization');
  if(!h) return res.status(401).json({message:'Access denied: no token provided'});
  const token=h.split(' ')[1];
  if(!token) return res.status(401).json({message:'Access denied: invalid token format'});
  try{
    const decoded=jwt.verify(token, process.env.JWT_SECRET);
    const user=await User.findById(decoded.id).select('-password');
    if(!user) return res.status(401).json({message:'User no longer exists'});
    if(user.isActive===false) return res.status(403).json({message:'Your account has been disabled. Please contact support.'});
    req.user={id:String(user._id), role:user.normalizedRole(), name:user.name, email:user.email};
    return next();
  }catch(e){ return res.status(401).json({message:'Invalid or expired token'}); }
}
function requireRole(...roles){ return (req,res,next)=>{ if(!req.user||!roles.includes(req.user.role)) return res.status(403).json({message:'You do not have permission to perform this action'}); return next(); }; }
auth.requireRole=requireRole; auth.adminOnly=requireRole('admin'); auth.managerOnly=requireRole('event_manager','admin');
module.exports=auth;
