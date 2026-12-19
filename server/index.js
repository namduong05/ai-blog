import "dotenv/config";
import { createApp } from "./app.js";
import { loadRuntimeConfig, validateRequiredEnv } from "./config/runtime.js";
import { initCloudinary } from "./config/cloudinary.js";
import connectDB from "./config/db.js";
import mongoose from "mongoose";
import { recoverExpiredAiCoins } from "./utils/aiCoins.js";
import Post from "./models/Post.js";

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
  await Post.updateMany({ reportPriority: true, moderationCase: null }, {
    $set: { moderationHidden: false, reportPriority: false },
    $unset: { moderationReason: 1 },
  }, { timestamps: false });
  let recovering;
  const recover = () => {
    recovering ??= recoverExpiredAiCoins()
      .catch((error) => console.error(JSON.stringify({ event: "ai_recovery_failed", type: error.name })))
      .finally(() => { recovering = undefined; });
    return recovering;
  };
  await recover();
  const recoveryInterval = setInterval(recover, 15_000).unref();
  initCloudinary();
  const server = app.listen(config.port, () => {
    console.log(JSON.stringify({ event: "server_listening", port: config.port }));
  });
  server.on("error", async (error) => {
    clearInterval(recoveryInterval);
    await recovering;
    console.error(JSON.stringify({ event: "listen_failed", code: error.code }));
    await mongoose.disconnect();
    process.exitCode = 1;
  });
  const shutdown = () => {
    clearInterval(recoveryInterval);
    server.close(async () => {
      await recovering;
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
