const Payment = require('../models/Payment');
const { createCrudController } = require('../utils/crudController');

module.exports = createCrudController(Payment, { populate: 'appointment patient' });
