// src/api/authApi.js
import { apiFetch } from "./client";

export const getCaptcha = () => {
  return apiFetch("/global/captcha/");
};

export const loginUser = (data) => {
  return apiFetch("/auth/login/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const registerUser = (data) => {
  return apiFetch("/auth/register/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const socialAuth = (data) => {
  return apiFetch("/auth/social/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const refreshToken = (refresh) => {
  return apiFetch("/auth/refresh/", {
    method: "POST",
    body: JSON.stringify({ refresh }),
  });
};

export const getMe = () => {
  return apiFetch("/auth/me/");
};

export const logoutUser = (refresh) => {
  return apiFetch("/auth/logout/", {
    method: "POST",
    body: JSON.stringify({ refresh }),
  });
};

// ===========================================================================
// FRONT PAGE BANNERS (ADMIN)
// ===========================================================================

export const getBanners = () => {
  return apiFetch("/auth/banners/");
};

export const createBanner = (formData) => {
  return apiFetch("/auth/banners/", {
    method: "POST",
    body: formData,
  });
};

export const updateBanner = (id, data, isFormData = false) => {
  return apiFetch(`/auth/banners/${id}/`, {
    method: "PATCH",
    body: isFormData ? data : JSON.stringify(data),
  });
};

export const deleteBanner = (id) => {
  return apiFetch(`/auth/banners/${id}/`, {
    method: "DELETE",
  });
};

export const setpassword = (data) => {
  return apiFetch("/auth/set-password/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ==========================================
// 1. OTP APIs (Signup & Forgot Password)
// ==========================================
export const requestOtp = (data) => {
  return apiFetch("/otp/request/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const verifyOtp = (data) => {
  return apiFetch("/otp/verify/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const resetForgotPassword = (data) => {
 
  return apiFetch("/auth/forgot-password/", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const uploadCustomersExcel = (file) => {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetch("/admin/users/upload-excel/", {
    method: "POST",
    body: formData,
  });
};

export const getExcelImportedCustomers = (page = 1, pageSize = 15, params = {}) => {
  const queryParams = new URLSearchParams(
    Object.fromEntries(
      Object.entries({ page, page_size: pageSize, ...params }).filter(
        ([, value]) => value !== "" && value !== null && value !== undefined,
      ),
    ),
  ).toString();

  return apiFetch(`/admin/users/excel-imported/?${queryParams}`);
};