require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/connect");
const User = require("../models/UserSchema");

const seedAdmin = async () => {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in your .env file.");
  }

  await connectDB();

  const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });

  if (existingAdmin) {
    console.log(`Admin already exists: ${ADMIN_EMAIL}`);
    await mongoose.connection.close();
    return;
  }

  await User.create({
    name: ADMIN_NAME || "HouseHunt Admin",
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: "admin",
    isVerified: true,
  });

  console.log(`Admin created: ${ADMIN_EMAIL}`);
  await mongoose.connection.close();
};

seedAdmin().catch(async (error) => {
  console.error(error.message);
  await mongoose.connection.close();
  process.exit(1);
});
