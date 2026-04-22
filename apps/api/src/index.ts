import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { createServer } from "http";
import { Server } from "socket.io";
import helmet from "helmet";
import { logger } from "./utils/logger";
import chatRoutes from "./routes/chat.routes";
import companyRoutes from "./routes/companies";
import documentRoutes from "./routes/document.routes";
import groqRoutes from "./routes/groq.routes";
import mlRoutes from "./routes/ml.routes";
import automationRoutes from "./routes/automation.routes";
import authRoutes from "./routes/auth";
import { connectDB } from "./config/database";
import { connectRedis } from "./config/redis";
import { errorHandler } from "./middleware/error.middleware";
import { startWorker, stopWorker } from "./services/jobWorker";
import { startScheduler, stopScheduler } from "./services/scheduler";

// Load root .env first, then local .env (local takes precedence for non-placeholder values)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const app = express();
const server = createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  },
});

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/v1/chat", chatRoutes);
app.use("/api/v1/companies", companyRoutes);
app.use("/api/v1/documents", documentRoutes);
app.use("/api/v1/groq", groqRoutes);
app.use("/api/v1/ml", mlRoutes);
app.use("/api/v1/automation", automationRoutes);
app.use("/api/v1/auth", authRoutes);
app.use(errorHandler);

io.on("connection", (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  // Join a company room so we can push targeted events
  socket.on("join:company", (companyId: string) => {
    if (companyId && typeof companyId === 'string') {
      socket.join(`company:${companyId}`);
      logger.info(`Socket ${socket.id} joined company:${companyId}`);
    }
  });

  socket.on("leave:company", (companyId: string) => {
    if (companyId && typeof companyId === 'string') {
      socket.leave(`company:${companyId}`);
    }
  });

  socket.on("disconnect", () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

const startServer = async () => {
  try {
    const databaseConnected = await connectDB();
    await connectRedis();

    if (databaseConnected) {
      // Start background automation only when MongoDB is available.
      startWorker();
      startScheduler();
      logger.info('Background automation started (job worker + scheduler)');
    } else {
      logger.warn('Background automation disabled because MongoDB is unavailable');
    }

    const PORT = process.env.PORT || 5000;
    server.on('error', (err: any) => {
      logger.error('Server error:', err);
    });
    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED REJECTION:", reason);
});

process.on("SIGTERM", async () => {
  logger.info("SIGTERM received");
  stopWorker();
  stopScheduler();
  server.close(() => process.exit(0));
});

process.on("SIGINT", async () => {
  logger.info("SIGINT received");
  stopWorker();
  stopScheduler();
  server.close(() => process.exit(0));
});

startServer();

export { app, io };
