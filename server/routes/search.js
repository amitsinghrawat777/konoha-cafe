const express = require('express');
const router = express.Router();
const { omniSearch } = require('../controllers/searchController');

router.get('/', omniSearch);

module.exports = router;
