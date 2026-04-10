const Client = require('../models/Client');

// ── Validation helpers ─────────────────────────────────────
const isValidPhone = (phone) => /^\d{10}$/.test(phone);

// ── GET all ───────────────────────────────────────────────
exports.getClients = async (req, res) => {
  try {
    const { search } = req.query;
    const query = search
      ? { $or: [{ name: { $regex: search, $options: 'i' } }, { phone: { $regex: search } }] }
      : {};
    const clients = await Client.find(query).sort('-totalVisits');
    res.json({ success: true, data: clients });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ── CREATE ────────────────────────────────────────────────
exports.createClient = async (req, res) => {
  try {
    const { phone, email } = req.body;

    // Safety Barrier 1 — phone format
    if (!isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Phone number must be exactly 10 digits.' });
    }

    // Safety Barrier 2 — phone uniqueness
    const phoneTaken = await Client.findOne({ phone });
    if (phoneTaken) {
      return res.status(409).json({ success: false, message: 'A client with this phone number already exists.' });
    }

    // Safety Barrier 3 — email uniqueness (optional field)
    if (email && email.trim()) {
      const emailTaken = await Client.findOne({ email: email.toLowerCase().trim() });
      if (emailTaken) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }
    }

    const client = await Client.create(req.body);
    res.status(201).json({ success: true, data: client });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// ── UPDATE ────────────────────────────────────────────────
exports.updateClient = async (req, res) => {
  try {
    const { phone, email } = req.body;
    const excludeId = req.params.id;

    // Safety Barrier 1 — phone format
    if (phone && !isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Phone number must be exactly 10 digits.' });
    }

    // Safety Barrier 2 — phone uniqueness (exclude self)
    if (phone) {
      const phoneTaken = await Client.findOne({ phone, _id: { $ne: excludeId } });
      if (phoneTaken) {
        return res.status(409).json({ success: false, message: 'A client with this phone number already exists.' });
      }
    }

    // Safety Barrier 3 — email uniqueness (exclude self)
    if (email && email.trim()) {
      const emailTaken = await Client.findOne({ email: email.toLowerCase().trim(), _id: { $ne: excludeId } });
      if (emailTaken) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }
    }

    const client = await Client.findByIdAndUpdate(excludeId, req.body, { new: true, runValidators: true });
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, data: client });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// ── DELETE ────────────────────────────────────────────────
exports.deleteClient = async (req, res) => {
  try {
    await Client.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Client deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ── GET by ID ─────────────────────────────────────────────
exports.getClientById = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, data: client });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
