const Service = require('../models/Service');
const { createCrudController } = require('../utils/crudController');

module.exports = createCrudController(Service);
