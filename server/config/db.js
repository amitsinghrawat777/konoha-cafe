const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error('MONGODB_URI is not set');
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    const hint = /querySrv/i.test(error.message)
      ? ' Check that your MongoDB URI host is correct and URL-encode special characters in the username/password, for example @ as %40.'
      : '';

    console.error(`MongoDB Error: ${error.message}${hint}`);
    process.exit(1);
  }
};

module.exports = connectDB;
