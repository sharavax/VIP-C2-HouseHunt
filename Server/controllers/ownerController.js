const createError = require("http-errors");
const { validationResult } = require("express-validator");
const Property = require("../models/PropertySchema");
const Booking = require("../models/BookingSchema");
const { emitRealtime } = require("../utils/realtime");

const validateRequest = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createError(422, errors.array().map((error) => error.msg).join(", "));
  }
};

const parseJsonField = (value, fallback, fieldName) => {
  if (value === undefined) return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch (error) {
    throw createError(400, `${fieldName} must be valid JSON`);
  }
};

const pickAllowedPropertyUpdates = (body) => {
  const allowedFields = [
    "title",
    "description",
    "propertyType",
    "listingType",
    "address",
    "rent",
    "securityDeposit",
    "maintenanceCharge",
    "bedrooms",
    "bathrooms",
    "areaSqFt",
    "furnishingStatus",
    "preferredTenants",
    "amenities",
    "rules",
    "availabilityDate",
    "status",
  ];

  return allowedFields.reduce((updates, field) => {
    if (body[field] !== undefined) updates[field] = body[field];
    return updates;
  }, {});
};

const getDashboard = async (req, res, next) => {
  try {
    const [totalProperties, activeProperties, rentedProperties, pendingBookings] = await Promise.all([
      Property.countDocuments({ owner: req.user._id }),
      Property.countDocuments({ owner: req.user._id, status: "active" }),
      Property.countDocuments({ owner: req.user._id, status: "rented" }),
      Booking.countDocuments({ owner: req.user._id, status: "pending" }),
    ]);

    res.json({
      success: true,
      stats: {
        totalProperties,
        activeProperties,
        rentedProperties,
        pendingBookings,
      },
    });
  } catch (error) {
    next(error);
  }
};

const addProperty = async (req, res, next) => {
  try {
    validateRequest(req);

    const images = (req.files || []).map((file, index) => ({
      url: `/uploads/${file.filename}`,
      filename: file.filename,
      isCover: index === 0,
    }));

    const property = await Property.create({
      ...pickAllowedPropertyUpdates(req.body),
      owner: req.user._id,
      address: parseJsonField(req.body.address, req.body.address, "address"),
      amenities: parseJsonField(req.body.amenities, [], "amenities"),
      rules: parseJsonField(req.body.rules, [], "rules"),
      preferredTenants: parseJsonField(req.body.preferredTenants, ["any"], "preferredTenants"),
      images,
    });

    res.status(201).json({ success: true, property });
    emitRealtime("properties:refresh", { reason: "property_added" });
  } catch (error) {
    next(error);
  }
};

const getMyProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, count: properties.length, properties });
  } catch (error) {
    next(error);
  }
};

const getMyPropertyById = async (req, res, next) => {
  try {
    const property = await Property.findOne({ _id: req.params.id, owner: req.user._id });

    if (!property) {
      throw createError(404, "Property not found");
    }

    res.json({ success: true, property });
  } catch (error) {
    next(error);
  }
};

const updateProperty = async (req, res, next) => {
  try {
    const updates = pickAllowedPropertyUpdates(req.body);

    if (req.body.address !== undefined) {
      updates.address = parseJsonField(req.body.address, req.body.address, "address");
    }
    if (req.body.amenities !== undefined) {
      updates.amenities = parseJsonField(req.body.amenities, [], "amenities");
    }
    if (req.body.rules !== undefined) {
      updates.rules = parseJsonField(req.body.rules, [], "rules");
    }
    if (req.body.preferredTenants !== undefined) {
      updates.preferredTenants = parseJsonField(req.body.preferredTenants, ["any"], "preferredTenants");
    }

    const updateQuery = { $set: updates };

    if (req.files?.length) {
      updateQuery.$push = {
        images: {
          $each: req.files.map((file) => ({
            url: `/uploads/${file.filename}`,
            filename: file.filename,
          })),
        },
      };
    }

    const property = await Property.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      updateQuery,
      { returnDocument: "after", runValidators: true }
    );

    if (!property) {
      throw createError(404, "Property not found");
    }

    res.json({ success: true, property });
    emitRealtime("properties:refresh", { reason: "property_updated" });
  } catch (error) {
    next(error);
  }
};

const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { status: "inactive" },
      { returnDocument: "after" }
    );

    if (!property) {
      throw createError(404, "Property not found");
    }

    res.json({ success: true, message: "Property deactivated successfully", property });
    emitRealtime("properties:refresh", { reason: "property_deactivated" });
  } catch (error) {
    next(error);
  }
};

const getOwnerBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ owner: req.user._id })
      .populate("user", "name email phone")
      .populate("property", "title address rent images")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, rejectionReason = "" } = req.body;
    const allowedStatuses = ["approved", "rejected", "completed"];

    if (!allowedStatuses.includes(status)) {
      throw createError(400, "Invalid booking status");
    }

    const booking = await Booking.findOne({ _id: req.params.bookingId, owner: req.user._id });

    if (!booking) {
      throw createError(404, "Booking not found");
    }

    if (booking.status !== "pending") {
      throw createError(400, "Only pending bookings can be updated by the owner");
    }

    if (status === "approved") {
      const alreadyApproved = await Booking.findOne({
        _id: { $ne: booking._id },
        property: booking.property,
        status: "approved",
      });

      if (alreadyApproved) {
        throw createError(409, "This property already has an approved booking");
      }

      const property = await Property.findById(booking.property);
      if (!property || property.status === "rented") {
        throw createError(409, "This property is already rented");
      }
    }

    booking.status = status;
    booking.rejectionReason = status === "rejected" ? rejectionReason : "";
    booking.approvedAt = status === "approved" ? new Date() : booking.approvedAt;
    await booking.save();

    if (status === "approved") {
      await Property.findByIdAndUpdate(booking.property, { status: "rented" });
    }

    res.json({ success: true, booking });
  } catch (error) {
    next(error);
  }
};

const Maintenance = require("../models/MaintenanceSchema");

const getOwnerMaintenanceRequests = async (req, res, next) => {
  try {
    const tickets = await Maintenance.find({ owner: req.user._id })
      .populate("user", "name email phone")
      .populate("property", "title address rent")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: tickets.length, tickets });
  } catch (error) {
    next(error);
  }
};

const dispatchTechnician = async (req, res, next) => {
  try {
    const { technicianName, technicianPhone, scheduledDate } = req.body;

    const ticket = await Maintenance.findOneAndUpdate(
      { _id: req.params.ticketId, owner: req.user._id },
      {
        status: "assigned",
        technicianName,
        technicianPhone,
        scheduledDate: new Date(scheduledDate),
      },
      { returnDocument: "after", runValidators: true }
    );

    if (!ticket) {
      throw createError(404, "Maintenance ticket not found");
    }

    emitRealtime("maintenance:updated", { ticket }, userRoom(ticket.user));
    emitRealtime("dashboard:refresh", { scope: "renter" }, userRoom(ticket.user));

    res.json({ success: true, ticket });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  addProperty,
  getMyProperties,
  getMyPropertyById,
  updateProperty,
  deleteProperty,
  getOwnerBookings,
  updateBookingStatus,
  getOwnerMaintenanceRequests,
  dispatchTechnician,
};
