const express = require('express');
const {
  adminLogin,
  doctorLogin,
  forgotPassword,
  login,
  me,
  patientLogin,
  register,
  resetPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/login/patient', patientLogin);
router.post('/login/doctor', doctorLogin);
router.post('/login/admin', adminLogin);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', protect, me);
router.get('/patient-only', protect, allowRoles('patient'), me);
router.get('/doctor-only', protect, allowRoles('doctor'), me);
router.get('/admin-only', protect, allowRoles('admin'), me);

module.exports = router;
