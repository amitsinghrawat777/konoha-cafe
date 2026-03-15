const Restaurant = require('../models/Restaurant');

// Get restaurant config (or create default if none exists)
exports.getRestaurant = async (req, res) => {
  try {
    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      restaurant = await Restaurant.create({});
    }
    res.json({ success: true, data: restaurant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update restaurant config
exports.updateRestaurant = async (req, res) => {
  try {
    let restaurant = await Restaurant.findOne();
    if (!restaurant) {
      restaurant = await Restaurant.create(req.body);
    } else {
      Object.assign(restaurant, req.body);
      await restaurant.save();
    }
    res.json({ success: true, data: restaurant });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
