require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/connect");
const User = require("../models/UserSchema");
const Property = require("../models/PropertySchema");
const Booking = require("../models/BookingSchema");

const faker = require("faker");

const run = async () => {
  try {
    await connectDB();

    console.log("Clearing existing data...");
    await Booking.deleteMany({});
    await Property.deleteMany({});
    await User.deleteMany({});

    const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";

    console.log("Creating admin user...");
    const admin = await User.create({
      name: "HouseHunt Admin",
      email: process.env.ADMIN_EMAIL || "admin@househunt.local",
      password: adminPassword,
      role: "admin",
      isVerified: true,
    });

    const owners = [];
    const renters = [];

    console.log("Creating owners and renters...");
    for (let i = 0; i < 5; i++) {
      const owner = await User.create({
        name: faker.name.findName(),
        email: `owner${i + 1}@example.com`,
        password: "Owner@123",
        role: "owner",
        isVerified: true,
      });
      owners.push(owner);

      const renter = await User.create({
        name: faker.name.findName(),
        email: `renter${i + 1}@example.com`,
        password: "Renter@123",
        role: "user",
        isVerified: true,
      });
      renters.push(renter);
    }

    console.log("Creating properties...");
    const sampleAmenities = [
      "wifi",
      "ac",
      "parking",
      "lift",
      "power_backup",
      "gym",
      "pool",
    ];

    const properties = [];
    for (let i = 0; i < 20; i++) {
      const owner = owners[i % owners.length];
      const city = ["Bengaluru", "Indore", "Mumbai", "Pune", "Chennai"][
        i % 5
      ];
      const property = await Property.create({
        owner: owner._id,
        title: `${faker.address.streetName()} ${["1BHK", "2BHK", "Studio"][i % 3]}`,
        description: faker.lorem.sentences(3),
        propertyType: ["apartment", "house", "studio"][i % 3],
        listingType: "rent",
        address: {
          line1: faker.address.streetAddress(),
          city,
          state: "Karnataka",
          country: "India",
          pincode: "560100",
          location: {
            type: "Point",
            coordinates: [77.5946 + Math.random() * 0.1, 12.9716 + Math.random() * 0.1],
          },
        },
        rent: Math.floor(5000 + Math.random() * 30000),
        securityDeposit: 5000,
        bedrooms: (i % 3) + 1,
        bathrooms: 1 + (i % 2),
        areaSqFt: 500 + Math.floor(Math.random() * 800),
        furnishingStatus: ["furnished", "semi_furnished", "unfurnished"][
          i % 3
        ],
        amenities: sampleAmenities.slice(0, (i % sampleAmenities.length) + 1),
        images: [
          {
            url: `https://source.unsplash.com/collection/483251/800x600?sig=${i}`,
            filename: "placeholder.jpg",
            caption: "Sample property image",
            isCover: true,
          },
        ],
        status: "active",
        verificationStatus: "approved",
      });
      properties.push(property);
    }

    console.log("Creating bookings...");
    for (let i = 0; i < 10; i++) {
      const renter = renters[i % renters.length];
      const property = properties[i % properties.length];
      await Booking.create({
        user: renter._id,
        owner: property.owner,
        property: property._id,
        moveInDate: new Date(Date.now() + (i + 7) * 24 * 60 * 60 * 1000),
        moveOutDate: new Date(Date.now() + (i + 30) * 24 * 60 * 60 * 1000),
        occupants: 1,
        monthlyRent: property.rent,
        securityDeposit: property.securityDeposit || 0,
        status: i % 3 === 0 ? "approved" : "pending",
      });
    }

    console.log("Seeding complete. Exiting.");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
};

run();
