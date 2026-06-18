const express = require('express');
const controller = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router
  .route('/')
  .get(protect, controller.list)
  .post(protect, allowRoles('patient', 'admin'), controller.create);

router.patch('/:id/status', protect, controller.updateStatus);

router
  .route('/:id')
  .get(protect, controller.getById)
  .put(protect, allowRoles('admin', 'doctor'), controller.update)
  .delete(protect, allowRoles('admin'), controller.remove);

module.exports = router;
