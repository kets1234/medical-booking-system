const express = require('express');
const controller = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/patients', protect, allowRoles('admin'), controller.listPatients);
router
  .route('/patients/:id')
  .put(protect, allowRoles('admin'), controller.updatePatient)
  .delete(protect, allowRoles('admin'), controller.deactivatePatient);

module.exports = router;
