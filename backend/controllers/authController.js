const User=require('../models/User'); const bcrypt=require('bcryptjs'); const jwt=require('jsonwebtoken');
const sign=(user)=>jwt.sign({id:user._id, role:user.normalizedRole()}, process.env.JWT_SECRET, {expiresIn:'7d'});
exports.register=async(req,res)=>{
  try{
    const {name,email,password}=req.body||{};
    if(!name||!email||!password) return res.status(400).json({message:'Name, email and password are required'});
    if(String(password).length<6) return res.status(400).json({message:'Password must be at least 6 characters'});
    const cleanEmail=String(email).trim().toLowerCase();
    if(await User.findOne({email:cleanEmail})) return res.status(400).json({message:'User already exists'});
    const hashed=await bcrypt.hash(password, await bcrypt.genSalt(10));
    // Role is never taken from the request: nobody can self-register as admin/manager.
    const user=await User.create({name:String(name).trim(), email:cleanEmail, password:hashed, role:'client'});
    return res.status(201).json({message:'User registered successfully', token:sign(user), user:user.toSafeJSON()});
  }catch(e){ console.error(e); return res.status(500).json({message:'Server error'}); }
};
exports.login=async(req,res)=>{
  try{
    const {email,password}=req.body||{};
    if(!email||!password) return res.status(400).json({message:'Email and password are required'});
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
