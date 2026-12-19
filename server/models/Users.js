import mongoose from "mongoose";

// Login account (used for authentication only)
const UserSchema = mongoose.Schema({
  id: { type: String },
  userId: { type: String, default: "" },
  username: { type: String, required: true, unique: true },
  name: { type: String, default: "" },
  fullName: { type: String, default: "" },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, default: "" },
  picture: { type: String, default: "" },
  role: { type: String, default: "Member" },
  country: { type: String, default: "" },
  // Real location saved from the browser
  showLocation: { type: Boolean, default: false },
  location: { lat: { type: Number }, lng: { type: Number } }
}, { timestamps: true });

const UserModel = mongoose.model("Users", UserSchema, "users");
export default UserModel;
