require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/connect");
const User = require("../models/UserSchema");
const Property = require("../models/PropertySchema");
const Booking = require("../models/BookingSchema");

const requireSeedPassword = () => {
  if (!process.env.SEED_PASSWORD || process.env.SEED_PASSWORD.length < 8) {
    throw new Error("Set SEED_PASSWORD in .env with at least 8 characters before seeding.");
  }

  return process.env.SEED_PASSWORD;
};

const upsertUser = async ({ name, email, role, password, phone }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return existingUser;
  }

  return User.create({
    name,
    email,
    role,
    password,
    phone,
    isVerified: true,
    status: "active",
  });
};

const seedDatabase = async () => {
  const seedPassword = requireSeedPassword();
  await connectDB();

  const admin = await upsertUser({
    name: process.env.ADMIN_NAME || "HouseHunt Admin",
    email: process.env.ADMIN_EMAIL || "admin@example.com",
    role: "admin",
    password: process.env.ADMIN_PASSWORD || seedPassword,
    phone: "+91 90000 00001",
  });

  const owner = await upsertUser({
    name: "Ravi House Owner",
    email: "owner@househunt.local",
    role: "owner",
    password: seedPassword,
    phone: "+91 90000 00002",
  });

  const user = await upsertUser({
    name: "Asha Tenant",
    email: "user@househunt.local",
    role: "user",
    password: seedPassword,
    phone: "+91 90000 00003",
  });

  const sampleProperties = [
    {
      owner: owner._id,
      title: "Modern 1BHK Near Metro",
      description: "Clean and well ventilated 1BHK with easy access to transport, market, and daily essentials.",
      propertyType: "apartment",
      address: {
        line1: "12 Green Avenue",
        landmark: "Near Metro Station",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
        country: "India",
        location: { type: "Point", coordinates: [77.5946, 12.9716] },
      },
      rent: 18000,
      securityDeposit: 50000,
      maintenanceCharge: 1500,
      bedrooms: 1,
      bathrooms: 1,
      areaSqFt: 650,
      furnishingStatus: "semi_furnished",
      preferredTenants: ["working_professionals", "family"],
      amenities: ["Wi-Fi", "Parking", "Power Backup", "Security"],
      rules: ["No smoking inside", "Maintain quiet hours after 10 PM"],
      status: "active",
      verificationStatus: "approved",
      verifiedBy: admin._id,
      verifiedAt: new Date(),
    },
    {
      owner: owner._id,
      title: "Spacious PG Room With Food",
      description: "Shared PG room suitable for students and working professionals with meals and laundry support.",
      propertyType: "pg",
      address: {
        line1: "44 Lake View Road",
        landmark: "Opposite City Park",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        country: "India",
        location: { type: "Point", coordinates: [73.8567, 18.5204] },
      },
      rent: 9500,
      securityDeposit: 15000,
      maintenanceCharge: 0,
      bedrooms: 1,
      bathrooms: 1,
      areaSqFt: 300,
      furnishingStatus: "furnished",
      preferredTenants: ["students", "working_professionals"],
      amenities: ["Food", "Laundry", "Wi-Fi", "CCTV"],
      rules: ["Entry closes at 11 PM", "Visitors allowed in common area only"],
      status: "active",
      verificationStatus: "approved",
      verifiedBy: admin._id,
      verifiedAt: new Date(),
    },
    {
      owner: owner._id,
      title: "Family House With Parking",
      description: "Independent house in a peaceful residential area with dedicated parking and nearby schools.",
      propertyType: "house",
      address: {
        line1: "8 Sunrise Colony",
        landmark: "Behind Community Hall",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500001",
        country: "India",
        location: { type: "Point", coordinates: [78.4867, 17.385] },
      },
      rent: 26000,
      securityDeposit: 78000,
      maintenanceCharge: 2000,
      bedrooms: 2,
      bathrooms: 2,
      areaSqFt: 1100,
      furnishingStatus: "unfurnished",
      preferredTenants: ["family"],
      amenities: ["Parking", "Water Supply", "Balcony"],
      rules: ["Pets allowed with owner approval", "Tenant handles electricity bill"],
      status: "active",
      verificationStatus: "approved",
      verifiedBy: admin._id,
      verifiedAt: new Date(),
    },
  ];

  const insertedProperties = [];

  for (const propertyData of sampleProperties) {
    const property = await Property.findOneAndUpdate(
      { title: propertyData.title, owner: owner._id },
      propertyData,
      { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
    );

    insertedProperties.push(property);
  }

  const firstProperty = insertedProperties[0];
  await Booking.findOneAndUpdate(
    { user: user._id, property: firstProperty._id, status: "pending" },
    {
      user: user._id,
      owner: owner._id,
      property: firstProperty._id,
      moveInDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      occupants: 1,
      monthlyRent: firstProperty.rent,
      securityDeposit: firstProperty.securityDeposit,
      message: "I would like to visit and discuss the rental terms.",
      status: "pending",
    },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true }
  );

  console.log("Database seeded successfully.");
  console.log("Seed accounts:");
  console.log(`Admin: ${admin.email}`);
  console.log("Owner: owner@househunt.local");
  console.log("User: user@househunt.local");
  console.log("Password: value of SEED_PASSWORD in your .env file");

  await mongoose.connection.close();
};

seedDatabase().catch(async (error) => {
  console.error(error.message);
  await mongoose.connection.close();
  process.exit(1);
});
