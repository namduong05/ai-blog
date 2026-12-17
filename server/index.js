import "dotenv/config";
import { createApp } from "./app.js";
import { loadRuntimeConfig, validateRequiredEnv } from "./config/runtime.js";
import { initCloudinary } from "./config/cloudinary.js";
import connectDB from "./config/db.js";
import mongoose from "mongoose";

let config;
try {
  validateRequiredEnv();
  config = loadRuntimeConfig();
} catch (error) {
  console.error(JSON.stringify({ event: "invalid_configuration", message: error.message }));
  process.exit(1);
}

try {
  const app = createApp(config);
  await connectDB();
  initCloudinary();
  const server = app.listen(config.port, () => {
    console.log(JSON.stringify({ event: "server_listening", port: config.port }));
  });
  server.on("error", async (error) => {
    console.error(JSON.stringify({ event: "listen_failed", code: error.code }));
    await mongoose.disconnect();
    process.exitCode = 1;
  });
  const shutdown = () => {
    server.close(async () => {
      await mongoose.disconnect();
    });
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
} catch (error) {
  console.error(JSON.stringify({ event: "startup_failed", type: error.name, code: error.code }));
  process.exitCode = 1;
  await mongoose.disconnect();
}
