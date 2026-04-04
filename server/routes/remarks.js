const express = require('express');
const {
  getAllRemarks,
  getAdminRemarks,
  createRemark,
  updateRemark,
  deleteRemark
} = require('../controllers/remarkController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getAllRemarks)
  .post(authorize('admin'), createRemark);

router.route('/admin')
  .get(authorize('admin'), getAdminRemarks);

router.route('/:id')
  .put(authorize('admin'), updateRemark)
  .delete(authorize('admin'), deleteRemark);

module.exports = router;
