const Employee = require('../models/Employee');
const User = require('../models/User');
const admin = require('firebase-admin');

exports.getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({ isActive: true }).populate('userId', 'email role hasMpin isActive').sort('name');
    res.json({ success: true, data: employees });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.createEmployee = async (req, res) => {
  try {
    const { systemAccess, systemEmail, systemPassword, systemRole, systemMpin, ...empData } = req.body;

    if (systemRole === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can create admin users' });
    }

    // ── Safety Barriers ──────────────────────────────────────
    if (!empData.phone || !/^\d{10}$/.test(empData.phone)) {
      return res.status(400).json({ success: false, message: 'Phone number must be exactly 10 digits.' });
    }
    const phoneTaken = await Employee.findOne({ phone: empData.phone, isActive: true });
    if (phoneTaken) {
      return res.status(409).json({ success: false, message: 'An employee with this phone number already exists.' });
    }
    if (systemAccess && systemEmail) {
      const emailTaken = await User.findOne({ email: systemEmail.toLowerCase().trim() });
      if (emailTaken) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }
    }
    // ─────────────────────────────────────────────────────────

    const employee = await Employee.create(empData);

    if (systemAccess && systemEmail && systemPassword && systemRole) {
      let userRecord;      try {
        userRecord = await admin.auth().createUser({
          email: systemEmail,
          password: systemPassword,
          displayName: empData.name
        });
      } catch (firebaseErr) {
        // Rollback employee if Firebase fails
        await Employee.findByIdAndDelete(employee._id);
        return res.status(400).json({ success: false, message: `Firebase Error: ${firebaseErr.message}` });
      }

      try {
        const userData = {
          name: empData.name,
          email: systemEmail,
          role: systemRole,
          phone: empData.phone || '',
          firebaseUid: userRecord.uid,
          authProvider: 'google'
        };
        // NOTE: We intentionally do not save the systemPassword into MongoDB as Firebase handles it.
        
        if (systemMpin && /^\d{4,6}$/.test(systemMpin)) {
          userData.mpin = systemMpin;
        }
        
        const user = await User.create(userData);
        employee.userId = user._id;
        await employee.save();
      } catch (mongoErr) {
        // Rollback Firebase user if Mongo fails
        await admin.auth().deleteUser(userRecord.uid);
        await Employee.findByIdAndDelete(employee._id);
        return res.status(400).json({ success: false, message: `MongoDB Error: ${mongoErr.message}` });
      }
    }

    const populated = await Employee.findById(employee._id).populate('userId', 'email role hasMpin isActive');
    res.status(201).json({ success: true, data: populated });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

exports.updateEmployee = async (req, res) => {
  try {
    const { systemAccess, systemEmail, systemPassword, systemRole, systemMpin, ...empData } = req.body;
    if (systemRole === 'admin' && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can grant admin privileges' });
    }
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    // ── Safety Barriers ──────────────────────────────────────
    if (empData.phone && !/^\d{10}$/.test(empData.phone)) {
      return res.status(400).json({ success: false, message: 'Phone number must be exactly 10 digits.' });
    }
    if (empData.phone) {
      const phoneTaken = await Employee.findOne({ phone: empData.phone, isActive: true, _id: { $ne: req.params.id } });
      if (phoneTaken) {
        return res.status(409).json({ success: false, message: 'An employee with this phone number already exists.' });
      }
    }
    if (systemAccess && systemEmail) {
      // Exclude the currently linked User doc from the check
      const emailTaken = await User.findOne({
        email: systemEmail.toLowerCase().trim(),
        ...(employee.userId ? { _id: { $ne: employee.userId } } : {}),
      });
      if (emailTaken) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }
    }
    // ─────────────────────────────────────────────────────────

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
          user.authProvider = 'google';
          // IMPORTANT: If systemPassword is provided, it should update Firebase password, not Mongo
          if (systemPassword) {
            await admin.auth().updateUser(user.firebaseUid, { password: systemPassword }).catch(e => console.error("Firebase update err", e));
          }
          if (systemMpin && /^\d{4,6}$/.test(systemMpin)) {
            user.mpin = systemMpin;
          }
          await user.save();
        }
      } else {
        // Create new linked user
        let userRecord;
        try {
          userRecord = await admin.auth().createUser({
            email: systemEmail,
            password: systemPassword,
            displayName: empData.name || employee.name
          });
        } catch (firebaseErr) {
            return res.status(400).json({ success: false, message: `Firebase Error: ${firebaseErr.message}` });
        }
        
        try {
          const userData = {
            name: empData.name || employee.name,
            email: systemEmail,
            role: systemRole,
            phone: empData.phone || employee.phone || '',
            firebaseUid: userRecord.uid,
            authProvider: 'google'
          };
          if (!systemPassword) {
            // Password is dealt with by Firebase, but must be passed via dashboard request
            return res.status(400).json({ success: false, message: 'Password required for new system access' });
          }
          if (systemMpin && /^\d{4,6}$/.test(systemMpin)) {
            userData.mpin = systemMpin;
          }
          const user = await User.create(userData);
          employee.userId = user._id;
        } catch (mongoErr) {
          await admin.auth().deleteUser(userRecord.uid);
          return res.status(400).json({ success: false, message: `MongoDB Error: ${mongoErr.message}` });
        }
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
