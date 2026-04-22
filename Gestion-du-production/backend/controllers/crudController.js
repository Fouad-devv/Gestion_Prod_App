// Generic CRUD factory — keeps controllers DRY
// Usage: const ctrl = crudController(Model, populateFields)

export const crudController = (Model, populateFields = []) => ({

  getAll: async (req, res) => {
    try {
      let query = Model.find();
      populateFields.forEach((f) => { query = query.populate(f); });
      const docs = await query.lean();
      res.json({ success: true, data: docs });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  getOne: async (req, res) => {
    try {
      let query = Model.findById(req.params.id);
      populateFields.forEach((f) => { query = query.populate(f); });
      const doc = await query.lean();
      if (!doc) return res.status(404).json({ success: false, message: 'Non trouvé' });
      res.json({ success: true, data: doc });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

 create: async (req, res) => {
  try {
    console.log("CREATE payload:", req.body);

    const doc = new Model({
      ...req.body, // ✅ prend tous les champs dynamiquement
      code: req.body.code?.toUpperCase().trim(),
      libelle: req.body.libelle?.trim(),
    });

    await doc.save();

    res.status(201).json({ success: true, data: doc });

  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Code déjà existant',
        detail: err.keyValue
      });
    }

    res.status(400).json({
      success: false,
      message: err.message
    });
  }
},

  update: async (req, res) => {
    try {
      const doc = await Model.findByIdAndUpdate(
        req.params.id,
        { ...req.body },
        { new: true, runValidators: true }
      );
      if (!doc) return res.status(404).json({ success: false, message: 'Non trouvé' });
      res.json({ success: true, data: doc });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  remove: async (req, res) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      if (!doc) return res.status(404).json({ success: false, message: 'Non trouvé' });
      res.json({ success: true, message: 'Supprimé avec succès' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
});