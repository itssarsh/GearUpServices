const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

function normalizedPhoneMatchSql(columnName, parameterPosition) {
  return `regexp_replace(COALESCE(${columnName}, ''), '\\D', '', 'g') = regexp_replace(COALESCE($${parameterPosition}, ''), '\\D', '', 'g')`;
}

function isWorkshopRole(role) {
  return role === "mechanic" || role === "admin";
}

async function sendEmail(user, token) {
  const resetPath = isWorkshopRole(user.role)
    ? "/workshop/reset-password"
    : "/reset-password";
  const resetLink = `http://localhost:3000${resetPath}?token=${token}&email=${encodeURIComponent(user.email)}`;
  console.log("Password reset link:", resetLink);
}

exports.getUsers = async (req, res) => {
  try {
    const users = await pool.query(
      "SELECT id, name, email, phone, address, role, created_at FROM users ORDER BY id"
    );

    res.json(users.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

async function createUserWithRole(req, res, role) {
  try {
    const { name, email, phone, address, password } = req.body;

    if (!name || !email || !phone || !password || !address) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const userExists = await pool.query(
      "SELECT * FROM users WHERE email = $1 OR phone = $2",
      [email, phone]
    );

    if (userExists.rows.length > 0) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await pool.query(
      "INSERT INTO users (name, email, phone, address, password, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, phone, address, role",
      [name, email, phone, address, hashedPassword, role]
    );

    res.json(newUser.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Signup failed" });
  }
}

exports.signup = async (req, res) => {
  return createUserWithRole(req, res, "customer");
};

exports.signupCustomer = async (req, res) => {
  return createUserWithRole(req, res, "customer");
};

exports.signupMechanic = async (req, res) => {
  const providedCode = req.body.mechanicAccessCode?.trim();
  const expectedCode = process.env.MECHANIC_SIGNUP_CODE?.trim();

  if (!expectedCode) {
    return res.status(503).json({
      error: "Mechanic signup is not configured yet",
    });
  }

  if (!providedCode || providedCode !== expectedCode) {
    return res.status(403).json({
      error: "Invalid mechanic access code",
    });
  }

  return createUserWithRole(req, res, "mechanic");
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (user.rows.length === 0) {
      return res.status(400).json({ error: "User not found" });
    }

    const validPassword = await bcrypt.compare(
      password,
      user.rows[0].password
    );

    if (!validPassword) {
      return res.status(400).json({ error: "Invalid password" });
    }

    const token = jwt.sign(
      { id: user.rows[0].id, role: user.rows[0].role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        phone: user.rows[0].phone,
        address: user.rows[0].address,
        role: user.rows[0].role,
      },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Login failed" });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const profileResult = await pool.query(
      "SELECT id, name, email, phone, address, role, created_at FROM users WHERE id = $1",
      [req.user.id]
    );

    if (profileResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = profileResult.rows[0];

    const statsResult = await pool.query(
      `
        SELECT
          (
            SELECT COUNT(*)
            FROM vehicles v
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
          )::INT AS vehicles_count,
          (
            SELECT COUNT(*)
            FROM service_records sr
            JOIN vehicles v ON v.id = sr.vehicle_id
            WHERE
              ($2 = 'admin')
              OR ($2 = 'mechanic' AND sr.mechanic_id = $1)
              OR (
                $2 = 'customer'
                AND (
                  v.owner_user_id = $1
                  OR ${normalizedPhoneMatchSql("v.owner_phone", 3)}
                )
              )
          )::INT AS service_records_count
      `,
      [req.user.id, user.role, user.phone]
    );

    res.json({
      ...user,
      stats: statsResult.rows[0],
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  const user = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  if (user.rows.length === 0) {
    return res.status(404).json({ message: "User not found" });
  }

  const token = crypto.randomBytes(32).toString("hex");

  await pool.query("UPDATE users SET reset_token = $1, token_expiry = $2 WHERE id = $3", [token, Date.now() + 15 * 60 * 1000, user.rows[0].id]);
  user.tokenExpiry = Date.now() + 15 * 60 * 1000; // 15 min

  await sendEmail(user.rows[0], token);

  res.json({ message: "Reset link sent" });
};

exports.resetPassword = async (req, res) => {
  const { email, token, newPassword } = req.body;

  const user = await pool.query("SELECT * FROM users WHERE email = $1", [email]);

  if (user.rows.length === 0 || user.rows[0].reset_token !== token) {
    return res.status(400).json({ message: "Invalid token" });
  }

  if (Date.now() > user.rows[0].token_expiry) {
    return res.status(400).json({ message: "Token expired" });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await pool.query("UPDATE users SET password = $1, reset_token = NULL, token_expiry = NULL WHERE id = $2", [hashedPassword, user.rows[0].id]);
  res.json({ message: "Password reset successful" });
};

exports.logout = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};
