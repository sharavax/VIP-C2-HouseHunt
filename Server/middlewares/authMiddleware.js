const jwt = require("jsonwebtoken");
const createError = require("http-errors");
const User = require("../models/UserSchema");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

    if (!token) {
      return next(createError(401, "Authentication token is required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user || user.status !== "active") {
      return next(createError(401, "User is not authorized"));
    }

    req.user = user;
    next();
  } catch (error) {
    next(createError(401, "Invalid or expired token"));
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(createError(403, "You do not have permission to access this resource"));
    }

    next();
  };
};

module.exports = { protect, authorize };
