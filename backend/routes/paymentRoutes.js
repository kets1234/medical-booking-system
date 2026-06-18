const createCrudRoutes = require('./crudRoutes');
const controller = require('../controllers/paymentController');

module.exports = createCrudRoutes(controller);
