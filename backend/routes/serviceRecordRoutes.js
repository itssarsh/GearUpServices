const express = require("express");
const auth = require("../middleware/auth");
const {
  createServiceRecord,
  getServiceRecordById,
  getServiceRecords,
  updateServiceRecord,
} = require("../controllers/serviceRecordController");

const router = express.Router();

router.get("/", auth, getServiceRecords);
router.post("/", auth, createServiceRecord);
router.get("/:id", auth, getServiceRecordById);
router.put("/:id", auth, updateServiceRecord);

module.exports = router;
