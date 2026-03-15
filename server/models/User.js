const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'] },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true },
  password: { type: String, required: [true, 'Password is required'], minlength: 6, select: false },
  role: { type: String, enum: ['admin', 'manager', 'chef', 'counter', 'staff'], default: 'admin' },
  phone: { type: String, default: '' },
  mpin: { type: String, select: false },
  hasMpin: { type: Boolean, default: false },
  avatar: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (this.isModified('mpin')) {
    if (this.mpin) {
      this.mpin = await bcrypt.hash(this.mpin, 10);
      this.hasMpin = true;
    } else {
      this.hasMpin = false;
    }
  }
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.matchMpin = async function (enteredMpin) {
  return await bcrypt.compare(enteredMpin, this.mpin);
};

module.exports = mongoose.model('User', userSchema);
