const express = require('express');
const router = express.Router();
const { getRecipeByMenuItem, saveRecipe } = require('../controllers/recipeController');
const { protect } = require('../middleware/auth');

router.use(protect);

// Routes for managing recipes tied to menu items
router.get('/menu/:menuItemId', getRecipeByMenuItem);
router.post('/menu/:menuItemId', saveRecipe);
// use post for both create and update for simplicity since it's an upsert

module.exports = router;
