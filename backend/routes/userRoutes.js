const express = require("express");
const auth = require("../middleware/auth");
const {
  getUsers,
  signup,
  signupCustomer,
  signupMechanic,
  login,
  logout,
  getProfile,
  forgotPassword,
  resetPassword,
} = require("../controllers/userController");

const router = express.Router();

router.get("/", getUsers);
router.get("/me", auth, getProfile);
router.post("/", signup);
router.post("/signup", signup);
router.post("/signup/customer", signupCustomer);
router.post("/signup/mechanic", signupMechanic);
router.post("/login", login);
router.post("/logout", auth, logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;
