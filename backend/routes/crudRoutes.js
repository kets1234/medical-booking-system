const express = require('express');

const createCrudRoutes = (controller) => {
  const router = express.Router();

  router.route('/').get(controller.list).post(controller.create);
  router
    .route('/:id')
    .get(controller.getById)
    .put(controller.update)
    .delete(controller.remove);

  return router;
};

module.exports = createCrudRoutes;
