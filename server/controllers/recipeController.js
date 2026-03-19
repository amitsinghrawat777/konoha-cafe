const Recipe = require('../models/Recipe');
const InventoryItem = require('../models/InventoryItem');

// Get recipe for a specific menu item
exports.getRecipeByMenuItem = async (req, res) => {
  try {
    const { menuItemId } = req.params;
    const recipe = await Recipe.findOne({ menuItemId }).populate('ingredients.inventoryItemId', 'name unit price');
    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }
    res.json({ success: true, data: recipe });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Create or update a recipe
exports.saveRecipe = async (req, res) => {
  try {
    const { menuItemId } = req.params;
    const { name, ingredients, instructions, yield: recipeYield, isActive } = req.body;

    // Validate ingredients against InventoryItem units
    for (let ing of ingredients) {
      const invItem = await InventoryItem.findById(ing.inventoryItemId);
      if (!invItem) {
        return res.status(400).json({ success: false, message: `Inventory item ${ing.inventoryItemId} not found` });
      }
      // Store the requested unit or fallback to base unit
      ing.unit = ing.unit || invItem.unit;
    }

    const payload = {
      menuItemId,
      name,
      ingredients,
      instructions,
      yield: recipeYield || 1,
      isActive: isActive !== undefined ? isActive : true
    };

    let recipe = await Recipe.findOne({ menuItemId });
    if (recipe) {
      recipe = await Recipe.findByIdAndUpdate(recipe._id, payload, { new: true, runValidators: true });
    } else {
      recipe = await Recipe.create(payload);
    }
    
    // Populate before returning
    await recipe.populate('ingredients.inventoryItemId', 'name unit price');
    
    res.json({ success: true, data: recipe });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
