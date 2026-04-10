const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'] },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true },
  firebaseUid: { type: String, unique: true, sparse: true },
  uid: { type: String, default: '' },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  password: {
    type: String,
    required: function () {
      return this.authProvider === 'local';
    },
    minlength: 6,
    select: false,
  },
  role: { type: String, enum: ['admin', 'manager', 'chef', 'counter', 'staff'], default: 'admin' },
  phone: { type: String, default: '' },
  mpin: { type: String, select: false },
  hasMpin: { type: Boolean, default: false },
  avatar: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 10);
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

userSchema.methods.matchMpin = async function (enteredMpin) {
  return await bcrypt.compare(enteredMpin, this.mpin);
};

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
