const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, default: "" },
    caption: { type: String, trim: true, default: "" },
    isCover: { type: Boolean, default: false },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator(value) {
          return (
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90
          );
        },
        message: "Coordinates must be [longitude, latitude]",
      },
    },
  },
  { _id: false }
);

const propertySchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Property title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [120, "Title must not exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Property description is required"],
      trim: true,
      maxlength: [2500, "Description must not exceed 2500 characters"],
    },
    propertyType: {
      type: String,
      enum: ["house", "apartment", "room", "pg", "hostel", "villa", "studio"],
      default: "room",
    },
    listingType: {
      type: String,
      enum: ["rent", "sale"],
      default: "rent",
    },
    address: {
      line1: { type: String, required: true, trim: true },
      line2: { type: String, trim: true, default: "" },
      landmark: { type: String, trim: true, default: "" },
      city: { type: String, required: true, trim: true, index: true },
      state: { type: String, required: true, trim: true },
      country: { type: String, trim: true, default: "India" },
      pincode: { type: String, required: true, trim: true },
      location: { type: locationSchema, default: undefined },
    },
    rent: {
      type: Number,
      required: [true, "Monthly rent is required"],
      min: [0, "Rent cannot be negative"],
      index: true,
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: [0, "Security deposit cannot be negative"],
    },
    maintenanceCharge: {
      type: Number,
      default: 0,
      min: [0, "Maintenance charge cannot be negative"],
    },
    bedrooms: {
      type: Number,
      default: 1,
      min: [0, "Bedrooms cannot be negative"],
    },
    bathrooms: {
      type: Number,
      default: 1,
      min: [0, "Bathrooms cannot be negative"],
    },
    areaSqFt: {
      type: Number,
      default: 0,
      min: [0, "Area cannot be negative"],
    },
    furnishingStatus: {
      type: String,
      enum: ["furnished", "semi_furnished", "unfurnished"],
      default: "semi_furnished",
    },
    preferredTenants: {
      type: [String],
      enum: ["family", "bachelors", "students", "working_professionals", "any"],
      default: ["any"],
    },
    amenities: {
      type: [String],
      default: [],
    },
    rules: {
      type: [String],
      default: [],
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    availabilityDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["draft", "active", "inactive", "rented", "rejected"],
      default: "active",
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    verifiedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: [0, "Rating cannot be less than 0"],
      max: [5, "Rating cannot be more than 5"],
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

propertySchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

propertySchema.index({ "address.location": "2dsphere" });
propertySchema.index({ title: "text", description: "text", "address.city": "text" });
propertySchema.index({ status: 1, verificationStatus: 1, rent: 1, createdAt: -1 });

module.exports = mongoose.model("Property", propertySchema);
