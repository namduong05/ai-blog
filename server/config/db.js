import mongoose from "mongoose";

const connectDB = () => mongoose.connect(process.env.CONNECTION_STRING, {
  serverSelectionTimeoutMS: 5000,
});

export default connectDB;
