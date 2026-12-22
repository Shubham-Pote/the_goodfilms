import { config } from "./config.js";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth, trustedOrigins } from "./auth.js";
import routes from "./routes/index.js";

const app = express();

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

app.use(express.json());

// Set up routes under /api
app.use("/api", routes);

const { PORT } = config;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Add a simple health check route for the root URL
app.get("/", (_req, res) => {
  res.json({ message: "The Good Films API is up and running!" });
});

export default app;
