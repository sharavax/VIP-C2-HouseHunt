const jwt = require("jsonwebtoken");
const createError = require("http-errors");
const { validationResult } = require("express-validator");
const User = require("../models/UserSchema");
const Property = require("../models/PropertySchema");
const Booking = require("../models/BookingSchema");
const Review = require("../models/ReviewSchema");
const { emitRealtime, userRoom, roleRoom, propertyRoom } = require("../utils/realtime");

const sendToken = (res, user, statusCode = 200) => {
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

  res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      isVerified: user.isVerified,
    },
  });
};

const validateRequest = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createError(422, errors.array().map((error) => error.msg).join(", "));
  }
};

const registerUser = async (req, res, next) => {
  try {
    validateRequest(req);

    const { name, email, password, phone, role = "user" } = req.body;
    const allowedRoles = ["user", "owner"];

    if (!allowedRoles.includes(role)) {
      throw createError(400, "Only user and owner accounts can register here");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw createError(409, "Email is already registered");
    }

    const user = await User.create({ name, email, password, phone, role });
    sendToken(res, user, 201);
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    validateRequest(req);

    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      throw createError(401, "Invalid email or password");
    }

    if (user.status !== "active") {
      throw createError(403, "Your account is not active");
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    sendToken(res, user);
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res) => {
  res.json({ success: true, user: req.user });
};

const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ["name", "phone", "avatar", "address"];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password");

    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

const browseProperties = async (req, res, next) => {
  try {
    const {
      city,
      minRent,
      maxRent,
      propertyType,
      furnishingStatus,
      bedrooms,
      amenities,
      search,
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {
      status: "active",
      verificationStatus: "approved",
    };

    if (city) filter["address.city"] = new RegExp(city, "i");
    if (propertyType) filter.propertyType = propertyType;
    if (furnishingStatus) filter.furnishingStatus = furnishingStatus;
    if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
    if (amenities) {
      const amenityList = String(amenities)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      if (amenityList.length) {
        filter.amenities = { $all: amenityList.map((item) => new RegExp(`^${item}$`, "i")) };
      }
    }
    if (search) filter.$text = { $search: search };
    if (minRent || maxRent) {
      filter.rent = {};
      if (minRent) filter.rent.$gte = Number(minRent);
      if (maxRent) filter.rent.$lte = Number(maxRent);
    }

    const safeLimit = Math.min(Number(limit), 50);
    const skip = (Number(page) - 1) * safeLimit;
    const [properties, total] = await Promise.all([
      Property.find(filter)
        .populate("owner", "name email phone")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit),
      Property.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: properties.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / safeLimit),
      properties,
    });
  } catch (error) {
    next(error);
  }
};

const getPropertyById = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id).populate("owner", "name email phone");

    if (!property || property.status !== "active" || property.verificationStatus !== "approved") {
      throw createError(404, "Property not found");
    }

    res.json({ success: true, property });
  } catch (error) {
    next(error);
  }
};

const createBooking = async (req, res, next) => {
  try {
    validateRequest(req);

    const property = await Property.findById(req.params.propertyId);
    if (!property || property.status !== "active" || property.verificationStatus !== "approved") {
      throw createError(404, "Property not found or unavailable");
    }

    if (String(property.owner) === String(req.user._id)) {
      throw createError(400, "Owners cannot book their own property");
    }

    const activeBooking = await Booking.findOne({
      property: property._id,
      status: "approved",
    });

    if (activeBooking) {
      throw createError(409, "This property is already booked");
    }

    const duplicateBooking = await Booking.findOne({
      user: req.user._id,
      property: property._id,
      status: { $in: ["pending", "approved"] },
    });

    if (duplicateBooking) {
      throw createError(409, "You already have an active booking request for this property");
    }

    const booking = await Booking.create({
      user: req.user._id,
      owner: property.owner,
      property: property._id,
      moveInDate: req.body.moveInDate,
      moveOutDate: req.body.moveOutDate,
      occupants: req.body.occupants,
      message: req.body.message,
      monthlyRent: property.rent,
      securityDeposit: property.securityDeposit,
    });

    emitRealtime("booking:created", { booking }, userRoom(property.owner));
    emitRealtime("dashboard:refresh", { scope: "owner" }, userRoom(property.owner));
    emitRealtime("dashboard:refresh", { scope: "admin" }, roleRoom("admin"));

    res.status(201).json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("property", "title address rent images status")
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

const cancelMyBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.bookingId, user: req.user._id });

    if (!booking) {
      throw createError(404, "Booking not found");
    }

    if (!["pending", "approved"].includes(booking.status)) {
      throw createError(400, "This booking cannot be cancelled");
    }

    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    await booking.save();

    if (booking.status === "cancelled" && booking.approvedAt) {
      await Property.findByIdAndUpdate(booking.property, { status: "active" });
      emitRealtime("property:updated", { propertyId: booking.property }, propertyRoom(booking.property));
      emitRealtime("properties:refresh", { reason: "booking_cancelled" });
    }

    emitRealtime("booking:updated", { booking }, userRoom(booking.owner));
    emitRealtime("dashboard:refresh", { scope: "bookings" }, userRoom(booking.owner));

    res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

const addFavorite = async (req, res, next) => {
  try {
    const propertyId = req.params.propertyId;
    const property = await Property.findById(propertyId);
    if (!property) throw createError(404, "Property not found");

    const user = await User.findById(req.user._id);
    if (!user) throw createError(404, "User not found");

    if (user.favorites && user.favorites.includes(propertyId)) {
      return res.status(200).json({ success: true, message: "Already in favorites" });
    }

    user.favorites = user.favorites || [];
    user.favorites.push(propertyId);
    await user.save();

    emitRealtime("favorite:updated", { propertyId, action: "added" }, userRoom(req.user._id));

    res.json({ success: true, message: "Added to favorites" });
  } catch (error) {
    next(error);
  }
};

const removeFavorite = async (req, res, next) => {
  try {
    const propertyId = req.params.propertyId;
    const user = await User.findById(req.user._id);
    if (!user) throw createError(404, "User not found");

    user.favorites = (user.favorites || []).filter((id) => String(id) !== String(propertyId));
    await user.save();

    emitRealtime("favorite:updated", { propertyId, action: "removed" }, userRoom(req.user._id));

    res.json({ success: true, message: "Removed from favorites" });
  } catch (error) {
    next(error);
  }
};

const getMyFavorites = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "favorites",
      populate: { path: "owner", select: "name email phone" },
    });

    res.json({ success: true, count: user.favorites.length, favorites: user.favorites });
  } catch (error) {
    next(error);
  }
};

const addReview = async (req, res, next) => {
  try {
    validateRequest(req);

    const propertyId = req.params.propertyId;
    const { rating, comment } = req.body;

    const property = await Property.findById(propertyId);
    if (!property) throw createError(404, "Property not found");

    const existing = await Review.findOne({ property: propertyId, user: req.user._id });
    if (existing) throw createError(409, "You have already reviewed this property");

    const review = await Review.create({
      user: req.user._id,
      property: propertyId,
      rating,
      comment,
    });

    // Aggregate stats
    const stats = await Review.aggregate([
      { $match: { property: property._id } },
      { $group: { _id: "$property", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    const ratingInfo = stats[0] || { avgRating: 0, count: 0 };
    await Property.findByIdAndUpdate(propertyId, {
      ratingAverage: Math.round(ratingInfo.avgRating * 10) / 10,
      ratingCount: ratingInfo.count,
    });

    emitRealtime("review:created", { propertyId, review, stats: ratingInfo }, propertyRoom(propertyId));
    emitRealtime("dashboard:refresh", { scope: "reviews" }, userRoom(property.owner));
    emitRealtime("properties:refresh", { reason: "review_added" });

    res.status(201).json({ success: true, review, stats: ratingInfo });
  } catch (error) {
    next(error);
  }
};

const getPropertyReviews = async (req, res, next) => {
  try {
    const propertyId = req.params.propertyId;
    const property = await Property.findById(propertyId);
    if (!property) throw createError(404, "Property not found");

    const reviews = await Review.find({ property: propertyId }).populate("user", "name avatar").sort({ createdAt: -1 });

    const stats = await Review.aggregate([
      { $match: { property: property._id } },
      { $group: { _id: "$property", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);

    res.json({ success: true, count: reviews.length, stats: stats[0] || { avgRating: null, count: 0 }, reviews });
  } catch (error) {
    next(error);
  }
};

const payBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.bookingId, user: req.user._id });
    if (!booking) {
      throw createError(404, "Booking not found");
    }

    if (booking.status !== "approved") {
      throw createError(400, "Booking must be approved by the owner before payment can be processed");
    }

    if (booking.paymentStatus === "paid") {
      throw createError(400, "Booking has already been paid");
    }

    booking.paymentStatus = "paid";
    booking.status = "completed";
    await booking.save();

    emitRealtime("booking:updated", { booking }, userRoom(booking.owner));
    emitRealtime("dashboard:refresh", { scope: "owner" }, userRoom(booking.owner));
    emitRealtime("dashboard:refresh", { scope: "renter" }, userRoom(req.user._id));
    emitRealtime("dashboard:refresh", { scope: "admin" }, roleRoom("admin"));

    res.json({ success: true, message: "Payment processed successfully", booking });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  browseProperties,
  getPropertyById,
  createBooking,
  getMyBookings,
  cancelMyBooking,
  addFavorite,
  removeFavorite,
  getMyFavorites,
  addReview,
  getPropertyReviews,
  payBooking,
};
