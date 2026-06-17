const express = require("express");
const { body } = require("express-validator");
const {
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
} = require("../controllers/ownerController");
const { protect, authorize } = require("../middlewares/authMiddleware");
const upload = require("../middlewares/uploadMiddleware");

const router = express.Router();

router.use(protect, authorize("owner"));

router.get("/dashboard", getDashboard);
router.get("/properties", getMyProperties);
router.get("/properties/:id", getMyPropertyById);

router.post(
  "/properties",
  upload.array("images", 8),
  [
    body("title").trim().isLength({ min: 3 }).withMessage("Title must be at least 3 characters"),
    body("description").trim().isLength({ min: 10 }).withMessage("Description must be at least 10 characters"),
    body("rent").isFloat({ min: 0 }).withMessage("Rent must be a positive number"),
    body("address").custom((value) => {
      if (!value) throw new Error("Address is required");

      let address;

      try {
        address = typeof value === "string" ? JSON.parse(value) : value;
      } catch (error) {
        throw new Error("Address must be valid JSON");
      }
      const requiredFields = ["line1", "city", "state", "pincode"];
      const missingField = requiredFields.find((field) => !address[field]);

      if (missingField) {
        throw new Error(`Address ${missingField} is required`);
      }

      return true;
    }),
  ],
  addProperty
);

router.put("/properties/:id", upload.array("images", 8), updateProperty);
router.delete("/properties/:id", deleteProperty);

router.get("/bookings", getOwnerBookings);
router.patch("/bookings/:bookingId/status", updateBookingStatus);

// Maintenance Requests
router.get("/maintenance", getOwnerMaintenanceRequests);
router.patch("/maintenance/:ticketId/dispatch", dispatchTechnician);

module.exports = router;
