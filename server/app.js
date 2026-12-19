import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";

import { loadRuntimeConfig } from "./config/runtime.js";
import * as routes from "./routes/index.js";
import errorHandler from "./middlewares/errorHandler.js";
import notificationsRoute from "./routes/notifications.js";
import socialRoute from "./routes/social.js";
import notFound from "./routes/notfound.js";

export function createApp({ origins, proxyHops } = loadRuntimeConfig()) {
  const app = express();
  app.disable("x-powered-by");
  if (proxyHops) app.set("trust proxy", proxyHops);

  app.use(cors({ origin: origins, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.get("/healthz", (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
  });

//routes
  app.use("/api/v1/auth", routes.authRoute);
  app.use("/api/v1/category", routes.categoryRoute);
  app.use("/api/v1/file", routes.fileRoute);
  app.use("/api/v1/post", routes.postRoute);
  app.use("/api/v1/ai", routes.aiRoute);
  app.use("/api/v1/notifications", notificationsRoute);
  app.use("/api/v1/people", socialRoute);

//not found route
  app.use(notFound);

//error handling middleware
  app.use(errorHandler);
  return app;
}
