import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { prisma } from "./config/db";
import routes from "./routes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL.split(","), credentials: false }));
app.use(express.json({ limit: "100kb" }));

app.use("/api", routes);
app.use("/api", (_req, res) => res.status(404).json({ message: "Route not found" }));
app.use(errorHandler);

const server = app.listen(env.PORT, () => console.log(`Campusly API running on http://localhost:${env.PORT}/api`));

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
