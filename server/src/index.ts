import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { prisma } from "./config/db";
import routes from "./routes";
import { errorHandler } from "./middleware/errorHandler";
import { LOCAL_POSTERS_DIR } from "./services/storageService";

const origins = env.CLIENT_URL.split(",").map((s) => s.trim()).filter(Boolean);
const isDevOrigin = (origin?: string) =>
  !origin ||
  origins.includes(origin) ||
  (process.env.NODE_ENV !== "production" && /^https?:\/\/(localhost|127\.0\.0\.1):517\d$/.test(origin));

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (origin, cb) => cb(null, isDevOrigin(origin)),
    credentials: false,
    exposedHeaders: ["Content-Disposition"],
  })
);
app.use(express.json({ limit: "100kb" }));

// Public posters static fallback when Supabase Storage env vars are not configured
app.use("/uploads/posters", express.static(LOCAL_POSTERS_DIR));

app.use("/api", routes);
app.use("/api", (_req, res) => res.status(404).json({ message: "Route not found" }));
app.use(errorHandler);

export const server = app.listen(env.PORT, () =>
  console.log(`Campusly API running on http://localhost:${(server.address() as import("node:net").AddressInfo).port}/api`)
);

const shutdown = async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
  process.exit(0);
};
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
