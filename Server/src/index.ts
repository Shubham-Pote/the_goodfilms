import { config } from "./config.js";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth, trustedOrigins } from "./auth.js";
import proxyRoutes from "./routes/proxyRoutes.js";
import { authenticateSession, requireTrustedOrigin } from "./middlewares/authMiddleware.js";
import routes from "./routes/index.js";

const app = express();
app.disable("x-powered-by");

app.use(
  cors({
    origin: trustedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  }),
);

// Better Auth must handle its requests before the JSON body parser consumes
// the request stream. Express 5 uses named wildcards.
app.all("/api/auth/*splat", toNodeHandler(auth));

// License requests must reach the player upstream byte-for-byte, including JSON.
app.use("/api/proxy", requireTrustedOrigin, authenticateSession, express.raw({ type: () => true, limit: "1mb" }), proxyRoutes);
app.use(express.json());

// Set up routes under /api
app.use("/api", routes);

const handleError: express.ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
    ? error.status : 500;
  res.status(status).json({ error: status === 500 ? "Internal server error" : "Invalid request" });
};
app.use(handleError);

const { PORT } = config;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

// Add a simple health check route for the root URL
app.get("/", (_req, res) => {
  res.json({ message: "The Good Films API is up and running!" });
});

export default app;
