export function getStoredUser() {
  try {
    const rawUser = localStorage.getItem("user");
    return rawUser ? JSON.parse(rawUser) : null;
  } catch (error) {
    return null;
  }
}

export function storeSession(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function isWorkshopRole(role) {
  return role === "mechanic" || role === "admin";
}

export function getPortalPrefixForRole(role) {
  return isWorkshopRole(role) ? "/workshop" : "";
}

export function getDashboardRouteForRole(role) {
  return `${getPortalPrefixForRole(role)}/dashboard`;
}

export function getLoginRouteForRole(role) {
  return isWorkshopRole(role) ? "/workshop/login" : "/";
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}
