import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { query } from "./config/db.js";
import { attachUser } from "./middleware/auth.js";
import { globalLimiter } from "./middleware/rateLimit.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { openapi } from "./docs/openapi.js";
import v1 from "./routes/v1/index.js";
import { sanitizeBody } from "./middleware/sanitize.js";

export const app = express();
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

// Swagger UI needs inline scripts, so it is mounted before the strict helmet policy.
app.get("/api/openapi.json", (req, res) => res.json(openapi));
app.use(
  "/api/docs",
  helmet({ contentSecurityPolicy: false }),
  swaggerUi.serve,
  swaggerUi.setup(openapi, { customSiteTitle: "GEM Smart Guide API" }),
);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
const allowedOrigins = ["https://gem-smart-guide-cyan.vercel.app"];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(sanitizeBody); // strips HTML tags from every JSON string (XSS defence in depth)
app.use(cookieParser());
app.use("/api", globalLimiter);
app.use(attachUser);

app.get("/api/health", async (req, res) => {
  try {
    await query("SELECT 1");
    res.json({
      status: "ok",
      database: "connected",
      time: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ status: "degraded", database: "unreachable" });
  }
});

app.use("/api/v1", v1);
app.use(notFound);
app.use(errorHandler);
