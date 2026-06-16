const createError = require("http-errors");
const User = require("../models/UserSchema");
const Property = require("../models/PropertySchema");
const Booking = require("../models/BookingSchema");
const { emitRealtime } = require("../utils/realtime");

const getDashboard = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalOwners,
      totalProperties,
      pendingProperties,
      totalBookings,
      pendingBookings,
      recentUsers,
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "owner" }),
      Property.countDocuments(),
      Property.countDocuments({ verificationStatus: "pending" }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: "pending" }),
      User.find().select("-password").sort({ createdAt: -1 }).limit(5),
    ]);

    res.json({
      success: true,
      stats: {
        users: totalUsers + totalOwners,
        properties: totalProperties,
        bookings: totalBookings,
        totalUsers,
        totalOwners,
        pendingProperties,
        pendingBookings,
      },
      recentUsers,
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!["active", "blocked", "pending"].includes(status)) {
      throw createError(400, "Invalid user status");
    }

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { status },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    if (!user) {
      throw createError(404, "User not found");
    }

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

const getAllProperties = async (req, res, next) => {
  try {
    const properties = await Property.find()
      .populate("owner", "name email phone status")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: properties.length, properties });
  } catch (error) {
    next(error);
  }
};

const verifyProperty = async (req, res, next) => {
  try {
    const { verificationStatus, reason = "" } = req.body;

    if (!["approved", "rejected"].includes(verificationStatus)) {
      throw createError(400, "verificationStatus must be approved or rejected");
    }

    const update = {
      verificationStatus,
      verifiedBy: req.user._id,
      verifiedAt: new Date(),
      rejectionReason: "",
    };

    if (verificationStatus === "rejected") {
      update.status = "rejected";
      update.rejectionReason = reason;
    } else {
      update.status = "active";
    }

    const property = await Property.findByIdAndUpdate(req.params.propertyId, update, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!property) {
      throw createError(404, "Property not found");
    }

    res.json({ success: true, property });
    emitRealtime("properties:refresh", { reason: "property_verified" });
  } catch (error) {
    next(error);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email phone")
      .populate("owner", "name email phone")
      .populate("property", "title address rent")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getAllUsers,
  updateUserStatus,
  getAllProperties,
  verifyProperty,
  getAllBookings,
};
