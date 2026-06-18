const express = require('express');
const controller = require('../controllers/medicalRecordController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', protect, controller.list);
router.post('/', protect, allowRoles('admin', 'doctor'), controller.create);
router.post('/upload', protect, allowRoles('patient', 'admin'), upload.single('document'), controller.uploadDocument);

router
  .route('/:id')
  .get(protect, controller.getById)
  .put(protect, allowRoles('admin', 'doctor'), controller.update)
  .delete(protect, allowRoles('patient', 'admin'), controller.remove);

module.exports = router;
