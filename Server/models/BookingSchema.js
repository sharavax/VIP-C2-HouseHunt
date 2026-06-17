const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Property",
      required: true,
      index: true,
    },
    moveInDate: {
      type: Date,
      required: [true, "Move-in date is required"],
    },
    moveOutDate: {
      type: Date,
    },
    occupants: {
      type: Number,
      default: 1,
      min: [1, "At least one occupant is required"],
    },
    monthlyRent: {
      type: Number,
      required: true,
      min: [0, "Monthly rent cannot be negative"],
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: [0, "Security deposit cannot be negative"],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, "Message must not exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled", "completed"],
      default: "pending",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
    documentName: {
      type: String,
      default: "",
    },
    signedAgreement: {
      type: Boolean,
      default: false,
    },
    signatureName: {
      type: String,
      default: "",
    },
    approvedAt: {
      type: Date,
    },
    cancelledAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

bookingSchema.pre("validate", function validateDates() {
  if (this.moveOutDate && this.moveOutDate <= this.moveInDate) {
    this.invalidate("moveOutDate", "Move-out date must be after move-in date");
  }
});

bookingSchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

bookingSchema.index({ user: 1, property: 1, status: 1 });
bookingSchema.index(
  { property: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "approved" },
  }
);

module.exports = mongoose.model("Booking", bookingSchema);
