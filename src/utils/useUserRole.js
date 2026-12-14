// /src/utils/useUserRole.js

import { useState, useEffect } from "react";

export const AUTH_CHANGE_EVENT = "eatpur-auth-change";

export function notifyAuthChange() {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function useUserRole() {
  const [role, setRole] = useState(() => localStorage.getItem("role"));

  useEffect(() => {
    const handleStorageChange = () => {
      setRole(localStorage.getItem("role"));
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(AUTH_CHANGE_EVENT, handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(AUTH_CHANGE_EVENT, handleStorageChange);
    };
  }, []);

  const normalizedRole =
    typeof role === "string" ? role.trim().toUpperCase() : null;

  return {
    role,
    isAdmin: normalizedRole === "ADMIN",
    isStaff: normalizedRole === "STAFF",
    isInventoryManager: normalizedRole === "INVENTORY_MANAGER",
    isCustomer: normalizedRole === "CUSTOMER",
    isAuthenticated: !!normalizedRole,
  };
}
