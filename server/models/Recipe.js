const mongoose = require('mongoose');

const recipeIngredientSchema = new mongoose.Schema({
  inventoryItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', required: true },
  quantity: { type: Number, required: true }, // Amount required
  unit: { type: String, required: true }, // e.g., 'g', 'ml' (should match InventoryItem unit or require conversion)
});

const recipeSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true, unique: true },
  name: { type: String, required: true }, // Name of the recipe (usually same as menu item)
  ingredients: [recipeIngredientSchema],
  instructions: { type: String, default: '' },
  yield: { type: Number, default: 1 }, // Number of servings this recipe produces
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Recipe', recipeSchema);
