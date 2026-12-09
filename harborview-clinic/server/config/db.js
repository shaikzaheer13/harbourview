const mongoose = require('mongoose');

module.exports = async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. Copy .env.example to .env and add your Atlas connection string.');

  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  // Make sure indexes (esp. the unique appointment-slot index) exist before serving requests.
  const models = ['User', 'Specialization', 'Doctor', 'Appointment'].map((n) => require(`../models/${n}`));
  await Promise.all(models.map((m) => m.init()));

  console.log(`✅ MongoDB connected: ${conn.connection.host} / ${conn.connection.name}`);
};
