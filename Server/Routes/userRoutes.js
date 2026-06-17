const express = require("express");
const { body } = require("express-validator");
const {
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
  subscribePremium,
  getPublicProfile,
  createMaintenanceRequest,
  getMyMaintenanceRequests,
  getMarketInsights,
} = require("../controllers/userController");
const { protect, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post(
  "/register",
  [
    body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
    body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("role").optional().isIn(["user", "owner", "admin"]).withMessage("Role must be user, owner, or admin"),
  ],
  registerUser
);

router.post(
  "/login",
  [
    body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  loginUser
);

router.get("/properties", browseProperties);
router.get("/properties/:id", getPropertyById);

router.get("/me", protect, getProfile);
router.put("/me", protect, updateProfile);
router.post("/me/subscribe", protect, subscribePremium);
router.get("/profile/:userId", protect, getPublicProfile);

// Favorites
router.post("/favorites/:propertyId", protect, authorize("user"), addFavorite);
router.delete("/favorites/:propertyId", protect, authorize("user"), removeFavorite);
router.get("/favorites/my", protect, authorize("user"), getMyFavorites);

// Reviews
router.post(
  "/properties/:propertyId/reviews",
  protect,
  authorize("user"),
  [body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5")],
  addReview
);
router.get("/properties/:propertyId/reviews", getPropertyReviews);

router.post(
  "/properties/:propertyId/bookings",
  protect,
  authorize("user"),
  [
    body("moveInDate")
      .isISO8601()
      .withMessage("A valid move-in date is required")
      .custom((value) => {
        const moveInDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (moveInDate < today) {
          throw new Error("Move-in date cannot be in the past");
        }

        return true;
      }),
    body("moveOutDate").optional().isISO8601().withMessage("Move-out date must be valid"),
    body("occupants").optional().isInt({ min: 1 }).withMessage("Occupants must be at least 1"),
  ],
  createBooking
);

router.get("/bookings/my", protect, authorize("user"), getMyBookings);
router.patch("/bookings/:bookingId/cancel", protect, authorize("user"), cancelMyBooking);
router.post("/bookings/:bookingId/pay", protect, authorize("user"), payBooking);

// Maintenance Requests
router.post("/maintenance", protect, authorize("user"), createMaintenanceRequest);
router.get("/maintenance/my", protect, authorize("user"), getMyMaintenanceRequests);

// Market Insights
router.get("/market-insights/:city", protect, getMarketInsights);

module.exports = router;
