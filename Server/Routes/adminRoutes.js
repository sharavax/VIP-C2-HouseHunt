const express = require("express");
const {
  getDashboard,
  getAllUsers,
  updateUserStatus,
  getAllProperties,
  verifyProperty,
  getAllBookings,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/dashboard", getDashboard);
router.get("/users", getAllUsers);
router.patch("/users/:userId/status", updateUserStatus);
router.get("/properties", getAllProperties);
router.patch("/properties/:propertyId/verify", verifyProperty);
router.get("/bookings", getAllBookings);

module.exports = router;
