const Staff = require("../models/Staff");

// @route   GET /api/staff
exports.getStaff = async (req, res) => {
  try {
    const { role, active } = req.query;
    const query = {};
    if (role)   query.role     = role;
    if (active) query.isActive = active === "true";
    const staff = await Staff.find(query).sort({ name: 1 });
    res.json({ success: true, data: staff });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   GET /api/staff/:id
exports.getStaffMember = async (req, res) => {
  try {
    const member = await Staff.findById(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: "Staff not found" });
    res.json({ success: true, data: member });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   POST /api/staff
exports.createStaff = async (req, res) => {
  try {
    const member = await Staff.create(req.body);
    res.status(201).json({ success: true, data: member });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @route   PUT /api/staff/:id
exports.updateStaff = async (req, res) => {
  try {
    const member = await Staff.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!member) return res.status(404).json({ success: false, message: "Staff not found" });
    res.json({ success: true, data: member });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @route   DELETE /api/staff/:id
exports.deleteStaff = async (req, res) => {
  try {
    const member = await Staff.findByIdAndDelete(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: "Staff not found" });
    res.json({ success: true, message: "Staff member removed" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @route   PATCH /api/staff/:id/toggle
exports.toggleActive = async (req, res) => {
  try {
    const member = await Staff.findById(req.params.id);
    if (!member) return res.status(404).json({ success: false, message: "Staff not found" });
    member.isActive = !member.isActive;
    await member.save();
    res.json({ success: true, data: member });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};
