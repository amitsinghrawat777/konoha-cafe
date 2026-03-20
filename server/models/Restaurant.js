const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name:      { type: String, default: 'Konoha Cafe' },
  tagline:   { type: String, default: 'Anime-Inspired Dining Experience' },
  address:   { type: String, default: 'Dehradun, Uttarakhand, India' },
  phone:     { type: String, default: '+91 135-KONOHA' },
  email:     { type: String, default: '' },
  website:   { type: String, default: '' },
  gst:       { type: String, default: '' },
  taxRate:   { type: Number, default: 5 },
  currency:  { type: String, default: 'INR' },
  timezone:  { type: String, default: 'Asia/Kolkata' },
  openTime:  { type: String, default: '10:00' },
  closeTime: { type: String, default: '23:00' },
  social: {
    instagram: { type: String, default: '' },
    facebook:  { type: String, default: '' },
    whatsapp:  { type: String, default: '' },
  },
  invoice: {
    logoUrl:     { type: String, default: '' },
    brandColor:  { type: String, default: '#000000' },
    taxNumber:   { type: String, default: '' },
    headerText:  { type: String, default: 'Thank you for dining with us!' },
    footerText:  { type: String, default: 'Please visit again.' },
    terms:       { type: String, default: 'Non-refundable' },
  },
}, { timestamps: true });

module.exports = mongoose.model('Restaurant', restaurantSchema);
