import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { allowedOrigins, production } from "./config/env";
import { getHealth } from "./controllers/healthController";
import blogRoutes from "./routes/blogRoutes";
import userRoutes from "./routes/userRoutes";
import adminRoutes from "./routes/adminRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import chartsRoutes from "./routes/chartsRoutes";

const app = express();
app.disable("x-powered-by");

app.use("/api", (_req, res, next) => {
  res.set({
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  });
  if (production) res.set("Strict-Transport-Security", "max-age=31536000");
  next();
});

app.use("/api", cors({
  origin: [...allowedOrigins],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
}));

app.use("/api", (req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      !allowedOrigins.has(req.get("Origin") ?? "")) {
    return res.status(403).json({ error: "Request origin is not allowed" });
  }
  next();
}, express.json({ limit: "100kb" }));

app.get("/api", getHealth);
app.use("/api", blogRoutes);
app.use("/api", userRoutes);
app.use("/api", dashboardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/charts", chartsRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (res.headersSent) {
    res.end();
    return;
  }

  const status = typeof error === "object" && error !== null && "status" in error
    ? error.status
    : undefined;
  if (status === 400) {
    res.status(400).json({ error: "Invalid request" });
  } else if (status === 413) {
    res.status(413).json({ error: "Request body is too large" });
  } else if (status === 415) {
    res.status(415).json({ error: "Unsupported request encoding" });
  } else {
    console.error("Unexpected API error");
    res.status(500).json({ error: "Internal server error" });
  }
};

app.use(handleError);

export { app };
