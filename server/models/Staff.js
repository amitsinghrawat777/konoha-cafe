const mongoose = require("mongoose");

const staffSchema = new mongoose.Schema(
  {
    name:             { type: String, required: true, trim: true },
    email:            { type: String, unique: true, sparse: true, lowercase: true },
    phone:            { type: String, required: true },
    role:             {
      type: String,
      enum: ["waiter", "chef", "manager", "cashier", "host", "cleaner"],
      required: true,
    },
    shift:            { type: String, enum: ["morning", "evening", "night", "full"], default: "morning" },
    salary:           { type: Number, default: 0 },
    isActive:         { type: Boolean, default: true },
    avatar:           { type: String, default: "" },
    joinDate:         { type: Date, default: Date.now },
    address:          { type: String, default: "" },
    emergencyContact: { type: String, default: "" },
    assignedTables:   [{ type: Number }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Staff", staffSchema);
