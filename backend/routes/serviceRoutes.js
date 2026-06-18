const createCrudRoutes = require('./crudRoutes');
const controller = require('../controllers/serviceController');

module.exports = createCrudRoutes(controller);
