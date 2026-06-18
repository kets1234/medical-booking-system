const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const createCrudController = (Model, options = {}) => ({
  list: asyncHandler(async (req, res) => {
    const query = Model.find();
    if (options.populate) query.populate(options.populate);
    const records = await query.sort({ createdAt: -1 });
    res.json(records);
  }),

  create: asyncHandler(async (req, res) => {
    const record = await Model.create(req.body);
    res.status(201).json(record);
  }),

  getById: asyncHandler(async (req, res) => {
    const query = Model.findById(req.params.id);
    if (options.populate) query.populate(options.populate);
    const record = await query;

    if (!record) {
      return res.status(404).json({ message: `${Model.modelName} not found` });
    }

    res.json(record);
  }),

  update: asyncHandler(async (req, res) => {
    const record = await Model.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!record) {
      return res.status(404).json({ message: `${Model.modelName} not found` });
    }

    res.json(record);
  }),

  remove: asyncHandler(async (req, res) => {
    const record = await Model.findByIdAndDelete(req.params.id);

    if (!record) {
      return res.status(404).json({ message: `${Model.modelName} not found` });
    }

    res.json({ message: `${Model.modelName} deleted` });
  }),
});

module.exports = { asyncHandler, createCrudController };
