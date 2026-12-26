// src/api/shop.js
import { apiFetch } from "./client";

// ===========================================================================
// RAZORPAY CHECKOUT & PAYMENT FLOW
// ===========================================================================

/**
 * Sends the cart payload to Django to calculate totals and generate a Razorpay Order ID.
 * @param {Object} payload - { items: [{ product_id: 1, quantity: 2 }], coupon_code: "OPTIONAL" }
 */
export const checkoutOrder = (payload) => {
  return apiFetch("/shop/checkout/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

/**
 * Verifies the Razorpay signature on the backend to finalize the transaction.
 * @param {Object} payload - { razorpay_payment_id, razorpay_order_id, razorpay_signature }
 */
export const verifyPayment = (payload) => {
  return apiFetch("/shop/verify-payment/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

// ===========================================================================
// ADMIN ORDER MANAGEMENT
// ===========================================================================

/**
 * Fetch list of all SaleOrders for the admin dashboard.
 * @param {Object} params - e.g., { payment_status: 'PAID', fulfillment_status: 'UNFULFILLED', search: '123' }
 */
export const getAdminOrders = (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([_, v]) => v !== "" && v !== null && v !== undefined,
    ),
  );
  const queryString = new URLSearchParams(cleanParams).toString();
  const url = queryString
    ? `/shop/admin/orders/?${queryString}`
    : "/shop/admin/orders/";
  return apiFetch(url, { method: "GET" });
};

/**
 * Fetch aggregated order statistics and financial metrics.
 */
export const getAdminOrderStats = () => {
  return apiFetch("/shop/admin/orders/stats/", { method: "GET" });
};

/**
 * Fetch the chronological timeline for a specific order.
 * @param {number} orderId
 */
export const getAdminOrderTimeline = (orderId) => {
  return apiFetch(`/shop/admin/orders/${orderId}/timeline/`, { method: "GET" });
};

// ===========================================================================
// ADMIN TRANSACTION MANAGEMENT
// ===========================================================================

/**
 * Fetch aggregated transaction analytics.
 * @param {Object} params - Optional: { date_from: 'YYYY-MM-DD', date_to: 'YYYY-MM-DD' }
 */
export const getAdminTransactionOverview = (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([_, v]) => v !== "" && v !== null && v !== undefined,
    ),
  );
  const queryString = new URLSearchParams(cleanParams).toString();
  const url = queryString
    ? `/shop/admin/orders/transactions/overview/?${queryString}`
    : "/shop/admin/orders/transactions/overview/";
  return apiFetch(url, { method: "GET" });
};

/**
 * Fetch list of all payment transactions for the admin dashboard.
 * @param {Object} params - Filters: page, status, processor, processor_type, date_from, date_to, min_amount, max_amount, search
 */
export const getAdminTransactions = (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([_, v]) => v !== "" && v !== null && v !== undefined,
    ),
  );
  const queryString = new URLSearchParams(cleanParams).toString();
  const url = queryString
    ? `/shop/admin/orders/transactions/?${queryString}`
    : "/shop/admin/orders/transactions/";
  return apiFetch(url, { method: "GET" });
};

export const getCustomerAddressHistory = (page = 1, pageSize = 15) => {
  const queryString = `?page=${page}&page_size=${pageSize}`;
  return apiFetch(`/shop/admin/customer-address-history/${queryString}`, {
    method: "GET",
  });
};

export const getCouponList = () => {
  return apiFetch("/shop/admin/coupons/", { method: "GET" });
};

export const createCoupon = (payload) => {
  return apiFetch("/shop/admin/coupons/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};

export const updateCoupon = (couponId, payload) => {
  return apiFetch(`/shop/admin/coupons/${couponId}/`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
};

export const deleteCoupon = (couponId) => {
  return apiFetch(`/shop/admin/coupons/${couponId}/`, {
    method: "DELETE",
  });
};

export const createAnnouncement = (payload) => {
  return apiFetch("/shop/admin/announcements/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export const updateAnnouncement = (announcementId, payload) => {
  return apiFetch(`/shop/admin/announcements/${announcementId}/`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export const deleteAnnouncement = (announcementId) => {
  return apiFetch(`/shop/admin/announcements/${announcementId}/`, {
    method: "DELETE",
  });
}

export const getAdminAnnouncementList = () => {
  return apiFetch("/shop/admin/announcements/", { method: "GET" });
}

export const getAnnouncementList = () => {
  return apiFetch("/shop/announcements/", { method: "GET" });
}


export const sendWhatsappMessage = (payload) => {
  return apiFetch("/whatsapp-send-message/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};
export const resendWhatsappMessage = (id) => {
  return apiFetch(`/whatsapp-send-message/${id}/resend/`, {
    method: "POST",
  });
};
export const getWhatsappTemplates = () => {
  return apiFetch("/whatsapp-templates/", { method: "GET" });
};

export const createWhatsappTemplate = (formData) => {
  return apiFetch("/whatsapp-templates/", {
    method: "POST",
    body: formData,
  });
};

export const updateWhatsappTemplate = (id, formData) => {
  return apiFetch(`/whatsapp-templates/${id}/`, {
    method: "PATCH",
    body: formData,
  });
};

export const deleteWhatsappTemplate = (id) => {
  return apiFetch(`/whatsapp-templates/${id}/`, {
    method: "DELETE",
  });
};


export const getAdminDashboard = (days = 30, chartRange = "this_month") => {
  const params = new URLSearchParams({
    days: String(days),
    chart_range: chartRange,
  });

  return apiFetch(`/admin-dashboard/admin/dashboard/?${params.toString()}`, {
    method: "GET",
  });
};

export const sendBulkSms = (payload) => {
  return apiFetch("/sms/bulk/send/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export const getSmsTemplates = () => {
  return apiFetch("/sms-templates/promo/", { method: "GET" });
}