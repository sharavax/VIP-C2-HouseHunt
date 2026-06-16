require("dotenv").config();

// Validate required environment variables early
const requiredEnvs = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];
const missing = requiredEnvs.filter((k) => !process.env[k]);
if (missing.length > 0) {
  console.error(
    `Missing required environment variables: ${missing.join(", ")}. Please create a .env file or set these variables.`
  );
  // Exit with non-zero code to avoid starting the server with insecure defaults
  process.exit(1);
}

const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/connect");
const userRoutes = require("./Routes/userRoutes");
const ownerRoutes = require("./Routes/ownerRoutes");
const adminRoutes = require("./Routes/adminRoutes");
const { notFound, errorHandler } = require("./middlewares/errorMiddleware");
const jwt = require('jsonwebtoken');
const http = require('http');
const { Server: IOServer } = require('socket.io');
const { setSocketServer, userRoom, roleRoom, propertyRoom } = require("./utils/realtime");
const chatRoutes = require('./Routes/chatRoutes');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  })
);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "HouseHunt API is running",
    version: "1.0.0",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/users", userRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/admin", adminRoutes);
app.use('/api/chat', chatRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 8000;

const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);

  const io = new IOServer(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  setSocketServer(io);

  // Authenticate socket connections using JWT passed in handshake auth
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error: token missing'));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = payload; // { id, role }
      return next();
    } catch (err) {
      return next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(userRoom(socket.user.id));
    socket.join(roleRoom(socket.user.role));

    // join a conversation room with another user
    socket.on('join', ({ otherUserId }) => {
      const room = `room_${[socket.user.id, otherUserId].sort().join('_')}`;
      socket.join(room);
    });

    socket.on("join_property", ({ propertyId }) => {
      if (propertyId) socket.join(propertyRoom(propertyId));
    });

    socket.on('private_message', async (data) => {
      try {
        const { to, content, propertyId } = data;
        const from = socket.user.id;
        const Chat = require('./models/ChatSchema');
        const message = await Chat.create({ from, to, property: propertyId, content });
        const populated = await message.populate([
          { path: "from", select: "name avatar role" },
          { path: "to", select: "name avatar role" },
          { path: "property", select: "title" },
        ]);

        const room = `room_${[from, to].sort().join('_')}`;
        io.to(room).emit('message', populated);
        io.to(userRoom(to)).emit("notification", {
          type: "chat",
          title: "New message",
          message: populated.content,
          propertyId,
        });
      } catch (err) {
        console.error('private_message error', err);
      }
    });

    socket.on('disconnect', () => {
    });
  });

  server.listen(PORT, () => {
    console.log(`HouseHunt server running on port ${PORT}`);
  });
};

startServer().catch((error) => {
  console.error(`Server startup failed: ${error.message}`);
  process.exit(1);
});
