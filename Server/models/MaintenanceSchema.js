const mongoose = require("mongoose");

const maintenanceSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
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
    category: {
      type: String,
      enum: ["plumbing", "electrical", "cleaning", "appliance", "other"],
      required: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: ["raised", "assigned", "resolved"],
      default: "raised",
      index: true,
    },
    technicianName: {
      type: String,
      default: "",
    },
    technicianPhone: {
      type: String,
      default: "",
    },
    scheduledDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

maintenanceSchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Maintenance", maintenanceSchema);
