import mongoose from "mongoose";

const connectDB = async () => {
  const connection = await mongoose.connect(process.env.CONNECTION_STRING, {
    serverSelectionTimeoutMS: 5000,
  });
  const topology = await connection.connection.db.admin().command({ hello: 1 });
  if (!topology.setName && topology.msg !== "isdbgrid") {
    throw Object.assign(new Error("MongoDB transactions require a replica set or sharded cluster."), {
      code: "MONGO_TRANSACTIONS_REQUIRED",
    });
  }
  return connection;
};

export default connectDB;
