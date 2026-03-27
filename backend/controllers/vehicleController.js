const pool = require("../config/db");

const allowedVehicleTypes = new Set([
  "car",
  "tractor",
  "bike",
  "truck",
  "other",
]);

async function getCurrentUser(userId) {
  const result = await pool.query(
    "SELECT id, name, phone, role FROM users WHERE id = $1",
    [userId]
  );

  return result.rows[0];
}

function normalizedPhoneMatchSql(columnName, parameterPosition) {
  return `regexp_replace(COALESCE(${columnName}, ''), '\\D', '', 'g') = regexp_replace(COALESCE($${parameterPosition}, ''), '\\D', '', 'g')`;
}

exports.createVehicle = async (req, res) => {
  try {
    const {
      registrationNumber,
      vehicleType,
      brand,
      model,
      manufactureYear,
      ownerName,
      ownerPhone,
      notes,
      ownerUserId,
    } = req.body;

    if (!registrationNumber || !vehicleType || !brand || !model) {
      return res.status(400).json({ error: "Vehicle details are required" });
    }

    const normalizedType = vehicleType.trim().toLowerCase();

    if (!allowedVehicleTypes.has(normalizedType)) {
      return res.status(400).json({ error: "Invalid vehicle type" });
    }

    const currentUser = await getCurrentUser(req.user.id);

    if (!currentUser) {
      return res.status(404).json({ error: "Logged in user not found" });
    }

    let resolvedOwnerName = ownerName?.trim();
    let resolvedOwnerPhone = ownerPhone?.trim();
    let resolvedOwnerUserId = ownerUserId || null;

    if (currentUser.role === "customer") {
      resolvedOwnerName = currentUser.name;
      resolvedOwnerPhone = currentUser.phone;
      resolvedOwnerUserId = currentUser.id;
    }

    if (!resolvedOwnerName || !resolvedOwnerPhone) {
      return res.status(400).json({ error: "Owner details are required" });
    }

    if (resolvedOwnerUserId) {
      const ownerResult = await pool.query(
        "SELECT id, name, phone FROM users WHERE id = $1",
        [resolvedOwnerUserId]
      );

      if (ownerResult.rows.length === 0) {
        return res.status(404).json({ error: "Selected owner not found" });
      }

      resolvedOwnerName = ownerResult.rows[0].name;
      resolvedOwnerPhone = ownerResult.rows[0].phone;
    } else {
      const ownerResult = await pool.query(
        `
          SELECT id, name, phone
          FROM users
          WHERE ${normalizedPhoneMatchSql("phone", 1)}
          ORDER BY id
          LIMIT 1
        `,
        [resolvedOwnerPhone]
      );

      if (ownerResult.rows.length > 0) {
        resolvedOwnerUserId = ownerResult.rows[0].id;
        resolvedOwnerName = ownerResult.rows[0].name;
        resolvedOwnerPhone = ownerResult.rows[0].phone;
      }
    }

    const vehicleResult = await pool.query(
      `
        INSERT INTO vehicles (
          registration_number,
          vehicle_type,
          brand,
          model,
          manufacture_year,
          owner_name,
          owner_phone,
          owner_user_id,
          created_by,
          notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `,
      [
        registrationNumber.trim().toUpperCase(),
        normalizedType,
        brand.trim(),
        model.trim(),
        manufactureYear || null,
        resolvedOwnerName,
        resolvedOwnerPhone,
        resolvedOwnerUserId,
        req.user.id,
        notes?.trim() || null,
      ]
    );

    res.status(201).json(vehicleResult.rows[0]);
  } catch (err) {
    console.error(err.message);

    if (err.code === "23505") {
      return res
        .status(400)
        .json({ error: "Vehicle with this registration number already exists" });
    }

    res.status(500).json({ error: "Failed to create vehicle" });
  }
};

exports.getVehicles = async (req, res) => {
  try {
    const currentUser = await getCurrentUser(req.user.id);

    if (!currentUser) {
      return res.status(404).json({ error: "Logged in user not found" });
    }

    const vehicles = await pool.query(
      `
        SELECT
          v.*,
          creator.name AS created_by_name
        FROM vehicles v
        LEFT JOIN users creator ON creator.id = v.created_by
        WHERE
          ($2 = 'admin')
          OR ($2 = 'mechanic' AND v.created_by = $1)
          OR (
            $2 = 'customer'
            AND (
              v.owner_user_id = $1
              OR ${normalizedPhoneMatchSql("v.owner_phone", 3)}
            )
          )
        ORDER BY v.created_at DESC, v.id DESC
      `,
      [req.user.id, currentUser.role, currentUser.phone]
    );

    res.json(vehicles.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch vehicles" });
  }
};
