const express = require("express");
const auth = require("../middleware/auth");
const {
  createVehicle,
  getVehicles,
} = require("../controllers/vehicleController");

const router = express.Router();

router.get("/", auth, getVehicles);
router.post("/", auth, createVehicle);

module.exports = router;
