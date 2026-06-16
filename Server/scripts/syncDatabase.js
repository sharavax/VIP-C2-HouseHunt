require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/connect");
const User = require("../models/UserSchema");
const Property = require("../models/PropertySchema");
const Booking = require("../models/BookingSchema");

const syncDatabase = async () => {
  await connectDB();

  await Promise.all([
    User.syncIndexes(),
    Property.syncIndexes(),
    Booking.syncIndexes(),
  ]);

  console.log("MongoDB indexes synced for User, Property, and Booking collections.");
  await mongoose.connection.close();
};

syncDatabase().catch(async (error) => {
  console.error(error.message);
  await mongoose.connection.close();
  process.exit(1);
});
