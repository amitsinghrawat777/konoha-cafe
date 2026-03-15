const Employee = require('../models/Employee');
const User = require('../models/User');

exports.getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({ isActive: true }).populate('userId', 'email role hasMpin isActive').sort('name');
    res.json({ success: true, data: employees });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createEmployee = async (req, res) => {
  try {
    const { systemAccess, systemEmail, systemPassword, systemRole, systemMpin, ...empData } = req.body;

    const employee = await Employee.create(empData);

    if (systemAccess && systemEmail && systemPassword && systemRole) {
      const userData = {
        name: empData.name,
        email: systemEmail,
        password: systemPassword,
        role: systemRole,
        phone: empData.phone || '',
      };
      if (systemMpin && /^\d{4,6}$/.test(systemMpin)) {
        userData.mpin = systemMpin;
      }
      const user = await User.create(userData);
      employee.userId = user._id;
      await employee.save();
    }

    const populated = await Employee.findById(employee._id).populate('userId', 'email role hasMpin isActive');
    res.status(201).json({ success: true, data: populated });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateEmployee = async (req, res) => {
  try {
    const { systemAccess, systemEmail, systemPassword, systemRole, systemMpin, ...empData } = req.body;

    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    Object.assign(employee, empData);

    if (systemAccess && systemEmail && systemRole) {
      if (employee.userId) {
        // Update existing linked user
        const user = await User.findById(employee.userId).select('+password');
        if (user) {
          user.name = empData.name || user.name;
          user.email = systemEmail;
          user.role = systemRole;
          user.phone = empData.phone || user.phone;
          user.isActive = true;
          if (systemPassword) user.password = systemPassword;
          if (systemMpin && /^\d{4,6}$/.test(systemMpin)) {
            user.mpin = systemMpin;
          }
          await user.save();
        }
      } else {
        // Create new linked user
        const userData = {
          name: empData.name || employee.name,
          email: systemEmail,
          password: systemPassword,
          role: systemRole,
          phone: empData.phone || employee.phone || '',
        };
        if (!userData.password) {
          return res.status(400).json({ success: false, message: 'Password required for new system access' });
        }
        if (systemMpin && /^\d{4,6}$/.test(systemMpin)) {
          userData.mpin = systemMpin;
        }
        const user = await User.create(userData);
        employee.userId = user._id;
      }
    } else if (!systemAccess && employee.userId) {
      // Revoke system access
      await User.findByIdAndUpdate(employee.userId, { isActive: false });
      employee.userId = null;
    }

    await employee.save();
    const populated = await Employee.findById(employee._id).populate('userId', 'email role hasMpin isActive');
    res.json({ success: true, data: populated });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (employee && employee.userId) {
      await User.findByIdAndUpdate(employee.userId, { isActive: false });
    }
    await Employee.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'Employee removed' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
