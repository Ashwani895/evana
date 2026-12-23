const User=require('../models/User'); const bcrypt=require('bcryptjs'); const jwt=require('jsonwebtoken');
const sign=(user)=>jwt.sign({id:user._id, role:user.normalizedRole()}, process.env.JWT_SECRET, {expiresIn:'7d'});
exports.register=async(req,res)=>{
  try{
    const {name,email,password}=req.body||{};
    if(!name||!email||!password) return res.status(400).json({message:'Name, email and password are required'});
    if(String(name).trim().length<2||String(name).trim().length>80) return res.status(400).json({message:'Name must be between 2 and 80 characters'});
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) return res.status(400).json({message:'Please provide a valid email address'});
    if(typeof password!=='string'||password.length<6||password.length>72) return res.status(400).json({message:'Password must be between 6 and 72 characters'});
    const cleanEmail=String(email).trim().toLowerCase();
    if(await User.findOne({email:cleanEmail})) return res.status(400).json({message:'User already exists'});
    const hashed=await bcrypt.hash(password, await bcrypt.genSalt(10));
    // Role is never taken from the request: nobody can self-register as admin/manager.
    const user=await User.create({name:String(name).trim(), email:cleanEmail, password:hashed, role:'client'});
    return res.status(201).json({message:'User registered successfully', token:sign(user), user:user.toSafeJSON()});
  }catch(e){ if(e.code===11000) return res.status(400).json({message:'User already exists'}); console.error(e); return res.status(500).json({message:'Server error'}); }
};
exports.login=async(req,res)=>{
  try{
    const {email,password}=req.body||{};
    if(!email||typeof password!=='string'||!password) return res.status(400).json({message:'Email and password are required'});
    const user=await User.findOne({email:String(email).trim().toLowerCase()});
    if(!user||!(await bcrypt.compare(password,user.password))) return res.status(400).json({message:'Invalid email or password'});
    if(user.isActive===false) return res.status(403).json({message:'Your account has been disabled. Please contact support.'});
    return res.json({token:sign(user), user:user.toSafeJSON()});
  }catch(e){ console.error(e); return res.status(500).json({message:'Server error'}); }
};
exports.me=async(req,res)=>{
  const user=await User.findById(req.user.id);
  if(!user) return res.status(404).json({message:'User not found'});
  return res.json({user:user.toSafeJSON()});
};

const crypto=require('crypto');
const {sendMail}=require('../utils/mailer');
const sha256=(v)=>crypto.createHash('sha256').update(String(v)).digest('hex');

// Always responds generically so account existence is never leaked.
exports.forgotPassword=async(req,res)=>{
  const generic={message:'If an account with that email exists, a password reset link has been sent.'};
  try{
    const email=String(req.body?.email||'').trim().toLowerCase();
    if(!email) return res.status(400).json({message:'Email is required'});
    const user=await User.findOne({email});
    if(user){
      const token=crypto.randomBytes(32).toString('hex');
      // findByIdAndUpdate: legacy accounts may fail full-document validation.
      await User.findByIdAndUpdate(user._id,{resetPasswordTokenHash:sha256(token),resetPasswordExpires:new Date(Date.now()+60*60*1000)});
      const base=(process.env.CLIENT_URL||'https://evana-6v92.vercel.app').split(',')[0].trim();
      await sendMail({to:user.email,subject:'Reset your Evana password',
        text:`Hi ${user.name},\n\nReset your Evana password using this link (valid for 1 hour):\n${base}/reset-password?token=${token}\n\nIf you did not request this, ignore this email.`});
    }
    return res.json(generic);
  }catch(e){ console.error(e); return res.json(generic); }
};

exports.resetPassword=async(req,res)=>{
  try{
    const {token,password}=req.body||{};
    if(!token||!password) return res.status(400).json({message:'Reset token and new password are required'});
    if(typeof password!=='string'||password.length<6||password.length>72) return res.status(400).json({message:'Password must be between 6 and 72 characters'});
    const user=await User.findOne({resetPasswordTokenHash:sha256(token),resetPasswordExpires:{$gt:new Date()}});
    if(!user) return res.status(400).json({message:'This reset link is invalid or has expired. Please request a new one.'});
    user.password=await bcrypt.hash(password, await bcrypt.genSalt(10));
    user.resetPasswordTokenHash=''; user.resetPasswordExpires=null;
    await user.save();
    return res.json({message:'Password updated. You can now log in with your new password.'});
  }catch(e){ console.error(e); return res.status(500).json({message:'Server error'}); }
};
