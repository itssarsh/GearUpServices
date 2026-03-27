const express = require("express");
const cors = require("cors");
require("dotenv").config();

const initializeDatabase = require("./init/initDb");
const userRoutes = require("./routes/userRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const serviceRecordRoutes = require("./routes/serviceRecordRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/users", userRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/service-records", serviceRecordRoutes);

async function startServer() {
  await initializeDatabase();

  app.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
  });
}

startServer();
