const serverless = require("serverless-http");
const mongoose = require("mongoose");
const app = require("../../src/app");
const connectDatabase = require("../../src/config/db");

let connectionPromise;
const ensureDatabase = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!connectionPromise) {
    connectionPromise = connectDatabase().catch((error) => {
      connectionPromise = null;
      throw error;
    });
  }
  await connectionPromise;
};

const handler = serverless(app);
module.exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    await ensureDatabase();
    return await handler(event, context);
  } catch (error) {
    console.error("DevTrack function error:", error.message);
    return {
      statusCode: 503,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "API temporarily unavailable. Check server configuration." })
    };
  }
};
