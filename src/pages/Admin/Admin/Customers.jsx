// src/pages/Admin/Admin/Customer.jsx
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  getAdminOrders,
  getCustomerAddressHistory,
  getSmsTemplates,
  getWhatsappTemplates,
  sendWhatsappMessage,
  sendBulkSms,
} from "../../../api/shop.js";
import {
  uploadCustomersExcel,
  getExcelImportedCustomers,
} from "../../../api/authApi.js";
import { fixMediaUrl } from "../../../utils/fixMediaUrl";

import EatpurTable from "./UniComps/Table";
import AlertToast from "./UniComps/AlertToast";
import {
  getSmsTemplateVariables,
  renderSmsPreview,
} from "./smsTemplateConfig";
import {
  FaEye,
  FaTimes,
  FaBoxOpen,
  FaSearch,
  FaWhatsapp,
  FaCheckCircle,
  FaSms,
  FaFileExcel,
  FaUpload,
} from "react-icons/fa";

const MAX_BULK_SMS_RECIPIENTS = 500;

const normalizeWhatsappPhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return "";
};

const normalizeSmsPhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (
    digits.length === 11 &&
    digits.startsWith("0") &&
    /^[6-9]\d{9}$/.test(digits.slice(1))
  ) {
    return `91${digits.slice(1)}`;
  }
  if (/^[1-9]\d{7,14}$/.test(digits)) return digits;
  return "";
};

const getCustomerPhoneRaw = (customer) => {
  const direct =
    customer?.customer_phone ||
    customer?.mobile ||
    customer?.phone ||
    customer?.consignee_phone ||
    "";
  if (direct) return String(direct).split(",")[0].trim();

  if (Array.isArray(customer?.addresses)) {
    const found = customer.addresses.find((a) => a?.consignee_phone);
    if (found?.consignee_phone) return String(found.consignee_phone).trim();
  }
  return "";
};

const getCustomerNameForPhone = (customer, phone) => {
  const normalizedPhone = normalizeSmsPhone(phone);
  const matchingAddress = Array.isArray(customer?.addresses)
    ? customer.addresses.find(
        (address) =>
          normalizeSmsPhone(address?.consignee_phone) === normalizedPhone &&
          String(address?.consignee_name || "").trim(),
      )
    : null;
  const candidates = [
    customer?.customer_name,
    customer?.user_name,
    customer?.username,
    customer?.name,
    matchingAddress?.consignee_name,
    customer?.consignee_name,
    ...(Array.isArray(customer?.addresses)
      ? customer.addresses.map((address) => address?.consignee_name)
      : []),
  ];

  for (const candidate of candidates) {
    const name = String(candidate || "").trim();
    if (!name || normalizeSmsPhone(name)) continue;
    return name.split(/[,;]/)[0].trim() || "Customer";
  }

  return "Customer";
};

const getCustomerSelectionKey = (customer) => {
  if (customer?.id !== undefined && customer?.id !== null && customer?.id !== "") {
    return String(customer.id);
  }
  const phone = normalizeWhatsappPhone(getCustomerPhoneRaw(customer));
  if (phone) return `phone:${phone}`;
  const email = String(customer?.customer_email || customer?.email || "").trim().toLowerCase();
  if (email) return `email:${email}`;
  const name = String(customer?.customer_name || customer?.username || customer?.name || customer?.consignee_name || "").trim();
  return `name:${name}`;
};

const replaceRecipientPlaceholders = (value, recipient) =>
  String(value ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replaceAll("{name}", recipient?.user_name || "Customer")
    .replaceAll("{order_id}", String(recipient?.order_id ?? ""))
    .replaceAll("{amount}", String(recipient?.amount ?? ""));

const resolveTemplateParams = (params, recipient) => {
  const list = Array.isArray(params)
    ? params
    : String(params || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

  return list
    .map((item) => replaceRecipientPlaceholders(item, recipient))
    .filter(Boolean);
};

const resolveTemplateButtons = (buttons, recipient, couponCodeOverride = "") => {
  if (!Array.isArray(buttons) || buttons.length === 0) return [];

  return buttons.map((btn) => {
    const parameters = Array.isArray(btn.parameters)
      ? btn.parameters.map((param) => ({
          ...param,
          ...(param.coupon_code !== undefined
            ? {
                coupon_code: replaceRecipientPlaceholders(
                  param.coupon_code,
                  recipient,
                ),
              }
            : {}),
          ...(param.text !== undefined
            ? { text: replaceRecipientPlaceholders(param.text, recipient) }
            : {}),
          ...(param.payload !== undefined
            ? {
                payload: replaceRecipientPlaceholders(param.payload, recipient),
              }
            : {}),
        }))
      : [];

    if (btn.sub_type === "copy_code") {
      const codeIndex = parameters.findIndex(
        (param) =>
          param &&
          typeof param === "object" &&
          (param.type === "coupon_code" || "coupon_code" in param),
      );
      const configuredCode =
        codeIndex >= 0 ? String(parameters[codeIndex].coupon_code || "").trim() : "";
      const fallbackCode = replaceRecipientPlaceholders(
        couponCodeOverride,
        recipient,
      );

      if (codeIndex >= 0 && !configuredCode && fallbackCode) {
        parameters[codeIndex] = {
          ...parameters[codeIndex],
          type: "coupon_code",
          coupon_code: fallbackCode,
        };
      } else if (codeIndex < 0 && fallbackCode) {
        parameters.push({
          type: "coupon_code",
          coupon_code: fallbackCode,
        });
      }
    }

    return { ...btn, parameters };
  });
};

const getButtonPreviewLabel = (btn) => {
  const firstParam = Array.isArray(btn?.parameters) ? btn.parameters[0] : {};
  if (btn?.sub_type === "copy_code") {
    return firstParam?.coupon_code
      ? `Copy code: ${firstParam.coupon_code}`
      : "Copy offer code";
  }
  if (btn?.sub_type === "url") {
    return firstParam?.text
      ? `Open link (${firstParam.text})`
      : "Visit website";
  }
  return firstParam?.payload || "Quick reply";
};

const renderBodyPreview = (templateFormat, params) => {
  if (!templateFormat) return "";
  return templateFormat.replace(/\{\{(\d+)\}\}/g, (match, num) => {
    const idx = Number(num) - 1;
    return params[idx] !== undefined && params[idx] !== "" ? params[idx] : match;
  });
};

const getFilenameFromUrl = (url = "") => {
  try {
    const clean = url.split("?")[0];
    const parts = clean.split("/");
    return parts[parts.length - 1] || "template.jpg";
  } catch {
    return "template.jpg";
  }
};

const getStatusBadgeClasses = (status) => {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "REJECTED":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-amber-50 text-amber-700 border-amber-200";
  }
};

const formatApiError = (err, fallback) => {
  const data = err?.response?.data;
  if (data) {
    if (typeof data === "string") return data;
    if (data?.combirds_response?.errorMessage) {
      return data.combirds_response.errorMessage;
    }
    if (data?.combirds_response?.message) {
      return data.combirds_response.message;
    }
    if (data?.detail) return data.detail;
    if (data?.message) return data.message;
    if (Array.isArray(data?.errors)) {
      return data.errors.join(" | ");
    }
    if (data?.errors && typeof data.errors === "object") {
      return Object.entries(data.errors)
        .map(([field, messages]) => {
          const text = Array.isArray(messages) ? messages.join(", ") : String(messages);
          return `${field}: ${text}`;
        })
        .join(" | ");
    }
    return JSON.stringify(data);
  }
  return err?.message || fallback;
};

const normalizeCustomers = (response) => {
  const payload = response?.data && !Array.isArray(response.data) ? response.data : response;
  const customerGroups = Array.isArray(payload) ? payload : payload?.results || payload?.data || [];
  const customers = customerGroups.map((customer) => {
    if (!Array.isArray(customer?.addresses)) return customer;

    const addresses = customer.addresses;
    const uniqueValues = (field) => [...new Set(
      addresses.map((address) => address?.[field]).filter(Boolean).map(String),
    )].join(", ");

    return {
      ...customer,
      addresses,
      consignee_name: uniqueValues("consignee_name"),
      consignee_phone: uniqueValues("consignee_phone"),
      consignee_alternate_phone: uniqueValues("consignee_alternate_phone"),
      drop_location: uniqueValues("drop_location"),
      drop_city: uniqueValues("drop_city"),
      drop_state: uniqueValues("drop_state"),
      drop_pincode: uniqueValues("drop_pincode"),
      order_count: addresses.reduce(
        (total, address) => total + (Number(address?.order_count) || 0),
        0,
      ),
      order_unpaid_count: addresses.reduce(
        (total, address) => total + (Number(address?.order_unpaid_count) || 0),
        0,
      ),
      order_ids: [...new Set([
        ...(Array.isArray(customer.order_ids) ? customer.order_ids : []),
        ...addresses.flatMap((address) =>
          Array.isArray(address?.order_ids) ? address.order_ids : [],
        ),
      ].map(String))],
    };
  });

  return {
    customers,
    total: Number(payload?.count || payload?.total || customers.length),
    hasNext: Boolean(payload?.next),
    hasPrevious: Boolean(payload?.previous),
  };
};

const normalizeAdminUsers = (response) => {
  const payload = response?.data && !Array.isArray(response.data) ? response.data : response;
  const users = Array.isArray(payload) ? payload : payload?.results || payload?.data || [];

  const customers = users.map((user) => ({
    ...user,
    id: user?.id ?? user?.urid,
    customer_name: user?.username || user?.name || "-",
    customer_phone: user?.mobile || user?.phone || "",
    customer_email: user?.email || "",
    role_name: user?.role?.role_name || (typeof user?.role === "string" ? user.role : "CUSTOMER"),
    order_count: Number(user?.order_count) || 0,
    order_unpaid_count: Number(user?.order_unpaid_count) || 0,
    order_ids: Array.isArray(user?.order_ids) ? user.order_ids : [],
  }));

  return {
    customers,
    total: Number(payload?.count || payload?.total || customers.length),
    hasNext: Boolean(payload?.next),
    hasPrevious: Boolean(payload?.previous),
  };
};

const getMediaUrl = (value) => {
  const rawValue = typeof value === "object" ? value?.url || value?.image || value?.file : value;
  if (!rawValue || typeof rawValue !== "string") return "";

  if (rawValue.startsWith("http://") || rawValue.startsWith("https://")) {
    return fixMediaUrl(rawValue);
  }

  return `https://eatpur.in${rawValue.startsWith("/") ? rawValue : `/${rawValue}`}`;
};

const getItemImage = (item, product) => {
  const media = product?.media || product?.images || product?.product_images || product?.media_files || product?.product_media || [];
  const firstMedia = Array.isArray(media) ? media[0] : media;

  return getMediaUrl(
    product?.image ||
      product?.thumbnail ||
      product?.image_url ||
      product?.product_image_url ||
      item?.product_image ||
      item?.product_image_url ||
      item?.image ||
      firstMedia,
  );
};

const getOrderItems = (order) => {
  const items = order?.items || order?.order_items || order?.line_items || order?.products;
  if (Array.isArray(items)) return items;

  if (order?.product || order?.product_id || order?.product_name || order?.name) {
    return [order];
  }

  return [];
};

const getOrderId = (order) => {
  if (!order || typeof order !== "object") return order;

  const reference = order.id ?? order.order_id ?? order.sale_order_id ?? order.order;
  return reference && typeof reference === "object" ? getOrderId(reference) : reference;
};

const normalizeOrderDetails = (orders) => {
  const groupedOrders = new Map();

  orders.forEach((order, index) => {
    const orderId = getOrderId(order) ?? `order-${index}`;
    const items = getOrderItems(order);
    const existingOrder = groupedOrders.get(orderId);

    if (existingOrder) {
      existingOrder.items.push(...items);
      return;
    }

    groupedOrders.set(orderId, {
      ...order,
      items: [...items],
    });
  });

  return Array.from(groupedOrders.values());
};

const getOrderResponseData = (response) => {
  let payload = response?.data ?? response;
  while (payload?.data && !Array.isArray(payload.data)) payload = payload.data;

  return {
    orders: Array.isArray(payload) ? payload : payload?.results || payload?.orders || [],
    count: Number(payload?.count) || 0,
    hasPagination: Boolean(payload && Object.prototype.hasOwnProperty.call(payload, "next")),
    hasNext: Boolean(payload?.next),
  };
};

const collectOrderPages = async (params, firstResponse) => {
  const firstPage = getOrderResponseData(firstResponse);
  const orders = [...firstPage.orders];
  const pageSize = firstPage.orders.length;
  const maxPages = pageSize > 0
    ? Math.ceil(Math.max(firstPage.count, pageSize) / pageSize)
    : 1;

  for (let page = 2; page <= maxPages; page += 1) {
    const pageData = getOrderResponseData(
      await getAdminOrders({ ...params, page }),
    );
    if (pageData.orders.length === 0) break;
    orders.push(...pageData.orders);
  }

  return orders;
};

const getAddressForOrder = (customer, order) => {
  const orderId = String(order?.id ?? order?.order_id ?? "");
  if (!orderId) return null;

  return customer?.addresses?.find((address) =>
    Array.isArray(address?.order_ids) &&
    address.order_ids.some((id) => String(id?.id ?? id?.order_id ?? id) === orderId),
  ) || null;
};

const getOrderDeliveryAddress = (order, customerAddress) => {
  const orderAddress = order?.shipping_address || order?.delivery_address || order?.address || {};
  const stringAddress = typeof orderAddress === "string" ? orderAddress : "";
  const parts = [
    customerAddress?.drop_location ||
      customerAddress?.address_line ||
      order?.drop_location ||
      order?.consignee_address ||
      (typeof orderAddress === "object"
        ? orderAddress.drop_location || orderAddress.address_line || orderAddress.street
        : ""),
    customerAddress?.drop_city || order?.drop_city || order?.city ||
      (typeof orderAddress === "object" ? orderAddress.city : ""),
    customerAddress?.drop_state || order?.drop_state || order?.state ||
      (typeof orderAddress === "object" ? orderAddress.state : ""),
    customerAddress?.drop_pincode || order?.drop_pincode || order?.pincode ||
      (typeof orderAddress === "object" ? orderAddress.pincode || orderAddress.postal_code : ""),
  ].filter(Boolean);

  return [...new Set(parts.map(String))].join(", ") || stringAddress || "-";
};

const customerOrderDetailsCache = new Map();
const customerOrderDetailsRequests = new Map();

const fetchCustomerOrderDetails = async (orderIds) => {
  const cacheKey = JSON.stringify([...orderIds].sort());
  if (customerOrderDetailsCache.has(cacheKey)) {
    return customerOrderDetailsCache.get(cacheKey);
  }
  if (customerOrderDetailsRequests.has(cacheKey)) {
    return customerOrderDetailsRequests.get(cacheKey);
  }

  const requestedIds = new Set(orderIds.map(String));
  const request = (async () => {
    const params = { order_ids: orderIds.join(","), page_size: orderIds.length };
    const firstPage = getOrderResponseData(
      await getAdminOrders({ ...params, page: 1 }),
    );
    const ordersById = new Map();
    const collectOrders = (orders) => {
      orders.forEach((order) => {
        const id = getOrderId(order);
        if (id !== undefined && requestedIds.has(String(id))) {
          ordersById.set(String(id), order);
        }
      });
    };

    collectOrders(firstPage.orders);
    const seenPages = new Set([
      firstPage.orders.map((order) => String(getOrderId(order) ?? "")).join(","),
    ]);

    for (
      let page = 2;
      page <= orderIds.length && ordersById.size < requestedIds.size;
      page += 1
    ) {
      const pageData = getOrderResponseData(
        await getAdminOrders({ ...params, page }),
      );
      if (pageData.orders.length === 0) break;

      const pageSignature = pageData.orders
        .map((order) => String(getOrderId(order) ?? ""))
        .join(",");
      if (seenPages.has(pageSignature)) break;
      seenPages.add(pageSignature);

      collectOrders(pageData.orders);
      if (pageData.hasPagination && !pageData.hasNext) break;
    }

    if (ordersById.size === 0) return [];

    const details = normalizeOrderDetails([...ordersById.values()]);
    if (ordersById.size === requestedIds.size) {
      customerOrderDetailsCache.set(cacheKey, details);
    }
    return details;
  })().finally(() => {
    customerOrderDetailsRequests.delete(cacheKey);
  });

  customerOrderDetailsRequests.set(cacheKey, request);
  return request;
};

function CustomerList({
  activeTab,
  customers,
  loading,
  error,
  onRetry,
  currentPage,
  totalPages,
  hasNext,
  hasPrevious,
  onPageChange,
  itemsPerPage,
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [orderDetails, setOrderDetails] = useState([]);
  const [modalError, setModalError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [activeModalTab, setActiveModalTab] = useState("paid");

  // Selection & Direct WhatsApp API Modal State
  const [selectedCustomers, setSelectedCustomers] = useState({});
  const [isWhatsappModalOpen, setIsWhatsappModalOpen] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [copyCodeOverride, setCopyCodeOverride] = useState("");
  const [waError, setWaError] = useState("");
  const [waSending, setWaSending] = useState(false);
  const [waProgress, setWaProgress] = useState({ current: 0, total: 0 });
  const [waResults, setWaResults] = useState([]);
  const [toast, setToast] = useState(null);

  // Bulk SMS Modal State
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [smsSending, setSmsSending] = useState(false);
  const [smsError, setSmsError] = useState("");
  const [smsTemplates, setSmsTemplates] = useState([]);
  const [smsTemplatesLoading, setSmsTemplatesLoading] = useState(false);
  const [, setSmsResult] = useState(null);
  const [smsProgress, setSmsProgress] = useState({ current: 0, total: 0 });
  const [selectedSmsTemplateId, setSelectedSmsTemplateId] = useState(null);

  // Clear selection when switching tabs
  useEffect(() => {
    setSelectedCustomers({});
  }, [activeTab]);

  const handleViewClick = async (customer) => {
    setSelectedCustomer(customer);
    setIsModalOpen(true);
    setModalLoading(true);
    setModalError("");
    setOrderDetails([]);
    setActiveModalTab("paid");

    try {
      const orderIds = [
        ...(Array.isArray(customer?.order_ids) ? customer.order_ids : []),
        customer?.order_id,
      ]
        .map(getOrderId)
        .filter(Boolean);
      const requestedOrderIds = new Set(orderIds.map(String));
      let matchingOrders = [];

      if (orderIds.length > 0) {
        matchingOrders = await fetchCustomerOrderDetails(orderIds);
      }

      if (matchingOrders.length < requestedOrderIds.size) {
        const searchTerms = [...new Set([
          customer?.customer_email,
          customer?.email,
          customer?.customer_phone,
          customer?.phone,
          ...(Array.isArray(customer?.addresses)
            ? customer.addresses.map((address) => address?.consignee_phone)
            : [customer?.consignee_phone]),
        ].map((term) => String(term || "").trim()).filter(Boolean))];
        const ordersById = new Map(
          matchingOrders.map((order) => [String(getOrderId(order)), order]),
        );

        for (const search of searchTerms) {
          const params = { search, page: 1, page_size: 100 };
          const searchedOrders = await collectOrderPages(
            params,
            await getAdminOrders(params),
          );
          searchedOrders.forEach((order) => {
            const orderId = getOrderId(order);
            if (orderId !== undefined && requestedOrderIds.has(String(orderId))) {
              ordersById.set(String(orderId), order);
            }
          });

          if (ordersById.size === requestedOrderIds.size) break;
        }

        matchingOrders = [...ordersById.values()];
      }

      if (matchingOrders.length === 0) throw new Error("No order details found.");
      setOrderDetails(normalizeOrderDetails(matchingOrders));
    } catch (err) {
      console.error("Product fetch error:", err);
      setModalError(err.message || "Something went wrong while fetching details.");
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setOrderDetails([]);
  };

  // Selection Handlers
  const handleToggleCustomerSelection = (customer, isSelected) => {
    const key = String(customer.id);
    setSelectedCustomers((current) => {
      const next = { ...current };
      if (isSelected) next[key] = customer;
      else delete next[key];
      return next;
    });
  };

  const handleToggleVisibleCustomers = (visibleCustomers, isSelected) => {
    setSelectedCustomers((current) => {
      const next = { ...current };
      visibleCustomers.forEach((customer) => {
        const key = String(customer.id);
        if (isSelected) next[key] = customer;
        else delete next[key];
      });
      return next;
    });
  };

  const selectedCustomerList = Object.values(selectedCustomers);

  const selectedWhatsappRecipients = Object.values(
    selectedCustomerList.reduce((acc, customer) => {
      const phone = getCustomerPhoneRaw(customer);
      const destination = normalizeWhatsappPhone(phone);
      if (destination && !acc[destination]) {
        const latestOrderId = Array.isArray(customer.order_ids) && customer.order_ids.length > 0
          ? customer.order_ids[0]
          : customer.order_id || "";
        acc[destination] = {
          destination,
          user_name: getCustomerNameForPhone(customer, phone),
          order_id: latestOrderId,
          amount: "",
        };
      }
      return acc;
    }, {}),
  );

  const selectedSmsRecipients = Object.values(
    selectedCustomerList.reduce((acc, customer) => {
      const phone = getCustomerPhoneRaw(customer);
      const mobile = normalizeSmsPhone(phone);
      if (mobile && !acc[mobile]) {
        acc[mobile] = {
          mobile,
          user_name: getCustomerNameForPhone(customer, phone),
        };
      }
      return acc;
    }, {}),
  );

  // Bulk SMS Handlers
  const handleOpenSmsModal = async () => {
    if (!selectedSmsRecipients.length) return;
    setSmsError("");
    setSmsResult(null);
    setIsSmsModalOpen(true);
    setSmsTemplatesLoading(true);

    try {
      const res = await getSmsTemplates();
      const data = res?.data ?? res;
      const templates = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data?.templates)
            ? data.templates
            : null;
      if (!templates) {
        throw new Error("The SMS templates response was not a list.");
      }
      setSmsTemplates(templates);
      const firstTemplate = templates[0];
      setSelectedSmsTemplateId(
        firstTemplate?.id ?? firstTemplate?.purpose ?? firstTemplate?.name ?? null,
      );
    } catch (err) {
      setSmsTemplates([]);
      setSelectedSmsTemplateId(null);
      setSmsError(formatApiError(err, "Failed to load SMS templates"));
    } finally {
      setSmsTemplatesLoading(false);
    }
  };

  const getSmsTemplateId = (template) =>
    template?.id ?? template?.purpose ?? template?.name;
  const getSmsTemplateBody = (template) =>
    template?.message_body ?? template?.body ?? "";
  const selectedSmsTemplate = smsTemplates.find(
    (template) => getSmsTemplateId(template) === selectedSmsTemplateId,
  );

  const handleSendBulkSms = async () => {
    if (!selectedSmsRecipients.length) {
      setSmsError("No valid mobile numbers found in the selected customers.");
      return;
    }
    if (!selectedSmsTemplate) {
      setSmsError("Choose an SMS template before sending.");
      return;
    }
    if (selectedSmsRecipients.length > MAX_BULK_SMS_RECIPIENTS) {
      setSmsError(`You can send SMS to a maximum of ${MAX_BULK_SMS_RECIPIENTS} customers at a time.`);
      return;
    }

    setSmsError("");
    setSmsResult(null);
    setToast(null);
    setSmsSending(true);
    setSmsProgress({ current: 0, total: selectedSmsRecipients.length });

    let totalSubmitted = 0;
    const responses = [];
    const failures = [];

    for (const [index, recipient] of selectedSmsRecipients.entries()) {
      const variables = getSmsTemplateVariables(
        selectedSmsTemplate,
        recipient.user_name,
      );
      if (variables[0]?.length > 100) {
        failures.push({
          name: recipient.user_name,
          mobile: recipient.mobile,
          message: "Customer name exceeds the 100-character SMS variable limit.",
        });
        setSmsProgress({ current: index + 1, total: selectedSmsRecipients.length });
        continue;
      }

      const payload = {
        purpose: selectedSmsTemplate.purpose || selectedSmsTemplate.name,
        mobile_numbers: [recipient.mobile],
        variables,
      };

      try {
        const res = await sendBulkSms(payload);
        const data = res?.data ?? res;
        const recipientCount = Number(data?.total_recipients);
        if (data?.status !== "SENT" || recipientCount !== 1) {
          throw new Error(
            data?.detail || `SMS was not confirmed for ${recipient.user_name}.`,
          );
        }
        totalSubmitted += recipientCount;
        responses.push(data);
      } catch (err) {
        failures.push({
          name: recipient.user_name,
          mobile: recipient.mobile,
          message: formatApiError(err, "Request failed"),
        });
      }
      setSmsProgress({ current: index + 1, total: selectedSmsRecipients.length });
    }

    const lastResponse = responses[responses.length - 1] || {};
    setSmsResult({
      total_recipients: totalSubmitted,
      failed_recipients: failures.length,
      status: failures.length
        ? totalSubmitted > 0 ? "PARTIAL" : "FAILED"
        : lastResponse.status || "SENT",
      transaction_id: lastResponse.transaction_id || "-",
      audit_id: lastResponse.audit_id || "-",
    });

    const summary = `SMS submitted to ${totalSubmitted}; failed for ${failures.length}.`;
    if (failures.length > 0) {
      const failureDetails = failures
        .map(({ name, mobile, message }) => `${name} (${mobile}): ${message}`)
        .join("\n");
      setSmsError(`Some SMS messages could not be submitted:\n${failureDetails}`);
    }
    setToast({
      type: failures.length === 0 ? "success" : "error",
      message: summary,
    });
    setSmsSending(false);
  };

  const fetchSavedTemplates = async () => {
    setTemplatesLoading(true);
    setWaError("");
    try {
      const res = await getWhatsappTemplates();
      const data = res?.data ?? res;
      const list = Array.isArray(data) ? data : data?.results || [];
      setSavedTemplates(list);

      if (list.length > 0) {
        setSelectedTemplateId(list[0].id);
      } else {
        setSelectedTemplateId(null);
      }
    } catch (err) {
      console.error("Failed to fetch WhatsApp templates:", err);
      setWaError(
        formatApiError(err, "Failed to load saved WhatsApp templates."),
      );
    } finally {
      setTemplatesLoading(false);
    }
  };

  const handleOpenWhatsappModal = () => {
    if (!selectedWhatsappRecipients.length) return;
    setWaError("");
    setWaResults([]);
    setWaProgress({ current: 0, total: 0 });
    setSelectedTemplateId(null);
    setCopyCodeOverride("");
    setIsWhatsappModalOpen(true);
    fetchSavedTemplates();
  };

  const selectedTemplate = savedTemplates.find(
    (tpl) => tpl.id === selectedTemplateId,
  );
  const selectedCopyCodeButtons = Array.isArray(
    selectedTemplate?.default_buttons,
  )
    ? selectedTemplate.default_buttons.filter(
        (button) => button?.sub_type === "copy_code",
      )
    : [];
  const hasMissingCouponCode = selectedCopyCodeButtons.some((button) => {
    const parameter = Array.isArray(button.parameters)
      ? button.parameters.find(
          (item) =>
            item &&
            typeof item === "object" &&
            (item.type === "coupon_code" || "coupon_code" in item),
        )
      : null;
    return !String(parameter?.coupon_code || "").trim();
  });

  const handleSendBulkWhatsApp = async () => {
    if (!selectedTemplate) {
      setWaError("Please select a template first.");
      return;
    }

    const campaignName = (
      selectedTemplate.campaign_name ||
      selectedTemplate.template_name ||
      ""
    ).trim();

    if (!campaignName) {
      setWaError(
        "Selected template does not have a valid campaign or template name.",
      );
      return;
    }

    if (hasMissingCouponCode && !copyCodeOverride.trim()) {
      setWaError(
        "This template has a Copy Code button without a coupon code. Enter a coupon code before sending.",
      );
      return;
    }

    setWaError("");
    setToast(null);
    setWaSending(true);
    setWaResults([]);
    setWaProgress({ current: 0, total: selectedWhatsappRecipients.length });

    let sent = 0;
    let failed = 0;
    const results = [];

    for (let i = 0; i < selectedWhatsappRecipients.length; i += 1) {
      const recipient = selectedWhatsappRecipients[i];
      const payload = {
        campaign_name: campaignName,
        destination: recipient.destination,
        user_name: recipient.user_name,
      };

      const templateParams = resolveTemplateParams(
        selectedTemplate.default_template_params,
        recipient,
      );
      if (templateParams.length > 0) {
        payload.template_params = templateParams;
      }

      if (selectedTemplate.image_url) {
        payload.media_url = selectedTemplate.image_url;
        payload.media_filename = getFilenameFromUrl(selectedTemplate.image_url);
      }

      const resolvedButtons = resolveTemplateButtons(
        selectedTemplate.default_buttons,
        recipient,
        copyCodeOverride,
      );
      if (resolvedButtons.length > 0) {
        payload.buttons = resolvedButtons;
      }

      try {
        const res = await sendWhatsappMessage(payload);
        const data = res?.data ?? res;

        if (data?.success) {
          sent += 1;
          results.push({
            destination: recipient.destination,
            name: recipient.user_name,
            ok: true,
            message: "Sent successfully",
          });
        } else {
          failed += 1;
          results.push({
            destination: recipient.destination,
            name: recipient.user_name,
            ok: false,
            message:
              data?.combirds_response?.errorMessage ||
              data?.combirds_response?.message ||
              "API returned success: false",
          });
        }
      } catch (err) {
        failed += 1;
        results.push({
          destination: recipient.destination,
          name: recipient.user_name,
          ok: false,
          message: formatApiError(err, "Request failed"),
        });
      }

      setWaProgress({
        current: i + 1,
        total: selectedWhatsappRecipients.length,
      });
      setWaResults([...results]);
    }

    setWaSending(false);
    setToast({
      type: failed === 0 ? "success" : "error",
      message: `WhatsApp batch complete — Submitted: ${sent}, Failed: ${failed}`,
    });
  };

  const columns =
    activeTab === "all"
      ? [
          { header: "Customer Name", accessor: "customerName" },
          { header: "Phone Number", accessor: "customerPhone" },
          { header: "Email", accessor: "customerEmail" },
          { header: "Role", accessor: "roleBadge" },
          { header: "Status", accessor: "statusBadge" },
        ]
      : [
          { header: "Customer Name", accessor: "customerName" },
          { header: "Phone Number", accessor: "customerPhone" },
          { header: "Paid Order Count", accessor: "orderCount" },
          { header: "Unpaid Order Count", accessor: "orderunpaidcount" },
          { header: "Email", accessor: "customerEmail" },
          { header: "Action", accessor: "actionBtn" },
        ];

  const rows = customers.map((customer) => {
    const selectionKey = getCustomerSelectionKey(customer);
    const isActive = customer.is_active !== false;

    return {
      ...customer,
      id: selectionKey,
      customerName: getCustomerNameForPhone(customer, getCustomerPhoneRaw(customer)),
      customerPhone: customer.customer_phone || customer.mobile || customer.phone || customer.consignee_phone || "-",
      orderCount: customer.order_count ?? "0",
      orderunpaidcount: customer.order_unpaid_count ?? "0",
      customerEmail: customer.customer_email || customer.email || "-",
      roleBadge: (
        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {customer.role_name || "CUSTOMER"}
        </span>
      ),
      statusBadge: (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isActive
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-rose-50 text-rose-700 border border-rose-200"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      ),
      actionBtn: (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleViewClick(customer);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg text-sm font-semibold transition-all duration-200 active:scale-95 shadow-sm"
        >
          <FaEye /> View
        </button>
      ),
    };
  });

  // Filter Logic for Tabs
  const paidStatuses = ["paid", "success", "completed"];
  const isPaidOrder = (status) => status && paidStatuses.includes(status.toLowerCase());

  const paidOrdersList = orderDetails.filter((order) => isPaidOrder(order.payment_status));
  const unpaidOrdersList = orderDetails.filter((order) => !isPaidOrder(order.payment_status));
  const expectedPaidOrders = Number(selectedCustomer?.order_count) || 0;
  const expectedUnpaidOrders = Number(selectedCustomer?.order_unpaid_count) || 0;
  const expectedTotalOrders = expectedPaidOrders + expectedUnpaidOrders;

  const currentOrdersToDisplay = activeModalTab === "paid" ? paidOrdersList : unpaidOrdersList;

  // WhatsApp Preview Helpers
  const firstRecipient = selectedWhatsappRecipients[0] || null;
  const previewParams = resolveTemplateParams(
    selectedTemplate?.default_template_params,
    firstRecipient,
  );
  const previewButtons = resolveTemplateButtons(
    selectedTemplate?.default_buttons,
    firstRecipient,
    copyCodeOverride,
  );
  const renderedPreview = renderBodyPreview(
    selectedTemplate?.template_format || "",
    previewParams,
  );

  // SMS Preview Helper
  const firstSmsRecipient = selectedSmsRecipients[0] || null;
  const renderedSmsPreview = renderSmsPreview(
    getSmsTemplateBody(selectedSmsTemplate),
    getSmsTemplateVariables(selectedSmsTemplate, firstSmsRecipient?.user_name),
  );

  return (
    <div className="space-y-4">
      {toast && <AlertToast type={toast.type} message={toast.message} />}

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50 p-4 text-sm text-rose-800">
          <span>{error}</span>
          <button onClick={onRetry} className="font-semibold underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[--color-eatpur-yellow-light] bg-white p-8 text-center text-sm text-slate-500">
          {activeTab === "all" ? "Loading uploaded customers..." : "Loading customer history..."}
        </div>
      ) : (
        <>
          {selectedCustomerList.length > 0 && (
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-slate-700">
                {selectedCustomerList.length} customer
                {selectedCustomerList.length === 1 ? "" : "s"} selected (
                {selectedWhatsappRecipients.length} unique phone number
                {selectedWhatsappRecipients.length === 1 ? "" : "s"})
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={handleOpenSmsModal}
                  disabled={
                    !selectedSmsRecipients.length ||
                    smsSending ||
                    smsTemplatesLoading ||
                    waSending
                  }
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaSms aria-hidden="true" /> Send Bulk SMS
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsappModal}
                  disabled={!selectedWhatsappRecipients.length || waSending || smsSending}
                  className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaWhatsapp aria-hidden="true" /> Send to WhatsApp
                </button>
              </div>
            </div>
          )}

          <EatpurTable
            columns={columns}
            data={rows}
            showActions={false}
            selectable
            selectedIds={Object.keys(selectedCustomers)}
            onToggleRow={handleToggleCustomerSelection}
            onToggleAll={handleToggleVisibleCustomers}
            currentPage={currentPage}
            itemsPerPage={itemsPerPage}
          />

          {(totalPages > 1 || hasNext || hasPrevious) && (
            <div className="flex items-center justify-between rounded-xl border border-[--color-eatpur-yellow-light] bg-white px-5 py-4 shadow-sm">
              <p className="text-sm text-[--color-eatpur-text]">
                Page <span className="font-semibold">{currentPage}</span>
                {totalPages > 0 && ` of ${totalPages}`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={!hasPrevious && currentPage === 1}
                  className="rounded border border-[--color-eatpur-yellow-light] px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 hover:bg-gray-50 transition-colors"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={!hasNext && currentPage >= totalPages}
                  className="rounded border border-[--color-eatpur-yellow-light] px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 hover:bg-gray-50 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Bulk SMS Modal */}
      {isSmsModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
            <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3.5 sm:px-6">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50">
                      <FaSms className="text-blue-600" />
                    </span>
                    Send Bulk SMS
                  </h3>
                  <p className="ml-10 mt-0.5 text-xs text-slate-500">
                    Sending to {selectedSmsRecipients.length} unique mobile number
                    {selectedSmsRecipients.length === 1 ? "" : "s"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={smsSending}
                  onClick={() => setIsSmsModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40"
                  aria-label="Close SMS modal"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {smsError && (
                  <div className="whitespace-pre-line rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {smsError}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Choose SMS template
                  </p>
                  {smsTemplatesLoading ? (
                    <p className="py-4 text-center text-sm text-slate-500">
                      Loading SMS templates...
                    </p>
                  ) : smsTemplates.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-500">
                      No SMS templates found.
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {smsTemplates.map((template, index) => {
                        const templateId = getSmsTemplateId(template);
                        const isSelected = templateId === selectedSmsTemplateId;
                        return (
                          <button
                            key={templateId ?? index}
                            type="button"
                            disabled={smsSending || smsTemplatesLoading}
                            onClick={() => setSelectedSmsTemplateId(templateId)}
                            className={`rounded-lg border p-3 text-left transition ${
                              isSelected
                                ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
                                : "border-slate-200 bg-white hover:border-slate-400"
                            }`}
                          >
                            <span className="block text-sm font-semibold text-slate-900">
                              {template.name}
                            </span>
                            <span className="mt-1 block text-xs text-slate-600">
                              {getSmsTemplateBody(template)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {renderedSmsPreview && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-blue-800">
                      Message preview
                    </p>
                    <p className="whitespace-pre-line text-xs text-slate-800">
                      {renderedSmsPreview}
                    </p>
                  </div>
                )}

                {smsSending && (
                  <div className="rounded-md bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                    Sending personalized SMS {smsProgress.current} / {smsProgress.total}...
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Recipients ({selectedSmsRecipients.length})
                  </p>
                  <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-slate-200 bg-slate-50 p-2.5">
                    {selectedSmsRecipients.map((recipient) => (
                      <span
                        key={recipient.mobile}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] text-slate-700"
                      >
                        {recipient.user_name} ({recipient.mobile})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6">
                <p className="hidden text-xs text-slate-500 sm:block">
                  Message is personalized for each selected customer.
                </p>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    disabled={smsSending}
                    onClick={() => setIsSmsModalOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleSendBulkSms}
                    disabled={
                      smsSending ||
                      smsTemplatesLoading ||
                      !selectedSmsRecipients.length ||
                      !selectedSmsTemplate
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FaSms />
                    {smsSending
                      ? "Sending..."
                      : `Send SMS to ${selectedSmsRecipients.length} Recipient${
                          selectedSmsRecipients.length === 1 ? "" : "s"
                        }`}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Direct WhatsApp Template Picker Modal */}
      {isWhatsappModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
            <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3.5 sm:px-6">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50">
                      <FaWhatsapp className="text-emerald-700" />
                    </span>
                    Choose template
                  </h3>
                  <p className="ml-10 mt-0.5 text-xs text-slate-500">
                    Send to {selectedWhatsappRecipients.length} selected customer
                    {selectedWhatsappRecipients.length === 1 ? "" : "s"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={waSending}
                  onClick={() => setIsWhatsappModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40"
                  aria-label="Close modal"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {waError && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {waError}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Saved Templates ({savedTemplates.length})
                    </h4>
                    <button
                      type="button"
                      disabled={templatesLoading || waSending}
                      onClick={fetchSavedTemplates}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 disabled:opacity-40"
                    >
                      Refresh
                    </button>
                  </div>

                  {templatesLoading ? (
                    <div className="text-sm text-slate-500 py-4 text-center">
                      Loading saved templates...
                    </div>
                  ) : savedTemplates.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-sm text-slate-500">
                      No saved templates found. Create a template in{" "}
                      <strong>Create WhatsApp Campaign</strong> first.
                    </div>
                  ) : (
                    <div
                      className={`grid max-h-56 grid-cols-1 gap-3 overflow-y-auto pr-1 ${
                        savedTemplates.length > 1 ? "sm:grid-cols-2" : ""
                      }`}
                    >
                      {savedTemplates.map((tpl) => {
                        const isSelected = tpl.id === selectedTemplateId;
                        const paramCount = Array.isArray(
                          tpl.default_template_params,
                        )
                          ? tpl.default_template_params.length
                          : 0;
                        const buttonCount = Array.isArray(tpl.default_buttons)
                          ? tpl.default_buttons.length
                          : 0;

                        return (
                          <div
                            key={tpl.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              if (!waSending) {
                                setSelectedTemplateId(tpl.id);
                                setCopyCodeOverride("");
                                setWaError("");
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                if (!waSending) {
                                  setSelectedTemplateId(tpl.id);
                                  setCopyCodeOverride("");
                                  setWaError("");
                                }
                              }
                            }}
                            className={`cursor-pointer rounded-lg border p-3 transition-all ${
                              isSelected
                                ? "border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700"
                                : "border-slate-200 bg-white hover:border-slate-400"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold font-mono text-slate-900 truncate flex items-center gap-1.5">
                                  {isSelected && (
                                    <FaCheckCircle className="text-emerald-700 shrink-0 text-xs" />
                                  )}
                                  {tpl.template_name}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {tpl.campaign_name
                                    ? `Campaign: ${tpl.campaign_name}`
                                    : `Campaign: ${tpl.template_name}`}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${getStatusBadgeClasses(
                                  tpl.status,
                                )}`}
                              >
                                {tpl.status || "PENDING"}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-2">
                              {tpl.template_format}
                            </p>

                            <div className="flex flex-wrap gap-1.5 mt-2">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {tpl.template_category}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {tpl.template_type}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {paramCount} params
                              </span>
                              {buttonCount > 0 && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                  {buttonCount} button
                                  {buttonCount === 1 ? "" : "s"}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedTemplate && (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    {selectedTemplate.status === "REJECTED" && (
                      <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                        This template is marked <strong>REJECTED</strong>. Sending
                        via Combirds is likely to fail.
                      </div>
                    )}

                    {hasMissingCouponCode && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Coupon Code (Required for Copy Code button)
                        </label>
                        <input
                          type="text"
                          value={copyCodeOverride}
                          onChange={(e) => setCopyCodeOverride(e.target.value)}
                          placeholder="e.g. WELCOME10"
                          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                    )}

                    {renderedPreview && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                          Preview (for {firstRecipient?.user_name || "Customer"})
                        </p>
                        {selectedTemplate.image_url && (
                          <img
                            src={selectedTemplate.image_url}
                            alt="Template header"
                            className="h-28 w-auto rounded border border-emerald-200 object-cover"
                          />
                        )}
                        <p className="text-xs text-slate-800 whitespace-pre-line">
                          {renderedPreview}
                        </p>
                        {selectedTemplate.template_footer && (
                          <p className="text-[10px] text-slate-500">
                            {selectedTemplate.template_footer}
                          </p>
                        )}
                        {previewButtons.length > 0 && (
                          <div className="space-y-1 border-t border-emerald-200/70 pt-2">
                            {previewButtons.map((btn, idx) => (
                              <div
                                key={idx}
                                className="rounded-md bg-white px-2.5 py-1.5 text-center text-xs font-semibold text-emerald-800 border border-emerald-200/70"
                              >
                                {getButtonPreviewLabel(btn)}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {waSending && (
                  <div className="rounded-md bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    Sending {waProgress.current} / {waProgress.total}...
                  </div>
                )}

                {waResults.length > 0 && (
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3 max-h-40 overflow-y-auto space-y-1.5">
                    {waResults.map((item) => (
                      <div
                        key={item.destination}
                        className="flex items-start justify-between gap-2 text-xs"
                      >
                        <span className="font-medium text-slate-700">
                          {item.name} ({item.destination})
                        </span>
                        <span
                          className={`text-right ${
                            item.ok ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {item.message}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6">
                <p className="hidden text-xs text-slate-500 sm:block">
                  {selectedTemplate?.template_name || "Select a template to continue"}
                </p>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    disabled={waSending}
                    onClick={() => setIsWhatsappModalOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={handleSendBulkWhatsApp}
                    disabled={waSending || !selectedTemplate}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FaWhatsapp />
                    {waSending
                      ? "Sending..."
                      : `Send to ${selectedWhatsappRecipients.length} Recipient${
                          selectedWhatsappRecipients.length === 1 ? "" : "s"
                        }`}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* PRODUCT DETAILS MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm transition-all duration-300 sm:p-6">
          <div className="my-3 flex max-h-[calc(100vh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/70 bg-[#fcfcfa] shadow-2xl sm:my-6 sm:max-h-[calc(100vh-3rem)]">

            <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 sm:p-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white shadow-sm">
                  <FaBoxOpen size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">Customer history</p>
                  <h3 className="truncate text-lg font-bold text-slate-900 sm:text-xl">Order details</h3>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 text-slate-400 shadow-sm transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500"
              >
                <FaTimes size={16} />
              </button>
            </div>

            <div className="min-h-[250px] overflow-y-auto p-4 sm:p-6">
              {modalLoading ? (
                <div className="flex min-h-[280px] flex-col items-center justify-center gap-3">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700"></div>
                  <p className="text-sm font-medium text-slate-500">Fetching order details...</p>
                </div>
              ) : modalError ? (
                <div className="rounded-2xl border border-rose-100 bg-rose-50 p-5 text-center">
                  <p className="font-medium text-rose-600">{modalError}</p>
                </div>
              ) : orderDetails.length > 0 ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Customer User Name</p>
                      <p className="mt-1 font-semibold text-slate-900">{selectedCustomer?.customer_name || orderDetails[0]?.customer_name || selectedCustomer?.consignee_name || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Customer Phone</p>
                      <p className="mt-1 font-semibold text-slate-900">{selectedCustomer?.customer_phone || orderDetails[0]?.customer_phone || selectedCustomer?.consignee_phone || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Customer Email</p>
                      <p className="mt-1 break-all text-slate-700">{selectedCustomer?.customer_email || orderDetails[0]?.customer_email || selectedCustomer?.consignee_email || "-"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">Total Orders</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {(Number(selectedCustomer?.order_count) || 0) +
                          (Number(selectedCustomer?.order_unpaid_count) || 0) ||
                          orderDetails.length}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-6 border-b border-slate-200">
                    <button
                      className={`pb-3 text-sm font-bold transition-all ${
                        activeModalTab === "paid"
                          ? "border-b-2 border-emerald-600 text-emerald-700"
                          : "border-b-2 border-transparent text-slate-400 hover:text-slate-600"
                      }`}
                      onClick={() => setActiveModalTab("paid")}
                    >
                      Paid Orders ({expectedPaidOrders || paidOrdersList.length})
                    </button>
                    <button
                      className={`pb-3 text-sm font-bold transition-all ${
                        activeModalTab === "unpaid"
                          ? "border-b-2 border-rose-500 text-rose-600"
                          : "border-b-2 border-transparent text-slate-400 hover:text-slate-600"
                      }`}
                      onClick={() => setActiveModalTab("unpaid")}
                    >
                      Unpaid Orders ({expectedUnpaidOrders || unpaidOrdersList.length})
                    </button>
                  </div>

                  {expectedTotalOrders > orderDetails.length && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      Showing details for {orderDetails.length} of {expectedTotalOrders} orders. The orders API has not returned all order records yet.
                    </p>
                  )}

                  <div className="space-y-4">
                    {currentOrdersToDisplay.length > 0 ? (
                      currentOrdersToDisplay.map((order, orderIndex) => {
                        const items = getOrderItems(order);
                        const orderAddress = getAddressForOrder(selectedCustomer, order);
                        const orderDate = order.order_date ? new Date(order.order_date).toLocaleString() : "-";
                        const trackingIds = Array.isArray(order.tracking_ids) ? order.tracking_ids : [];
                        const ekartStatuses = Array.isArray(order.ekart_statuses) ? order.ekart_statuses : [];

                        return (
                          <div key={order.id || order.order_id || orderIndex} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                              <div>
                                <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                                  Order #{order.id || order.order_id || "-"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">{orderDate}</p>
                              </div>
                              <div className="rounded-xl bg-emerald-50 px-3 py-2 text-right">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Total amount</p>
                                <p className="font-bold text-emerald-900">₹{order.total_amount || "0"}</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Consignee Name</p>
                                <p className="mt-1 font-semibold text-slate-800">
                                  {orderAddress?.consignee_name || order.consignee_name || order.consignee?.name || order.customer_name || "-"}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Consignee Phone</p>
                                <p className="mt-1 text-slate-700">
                                  {orderAddress?.consignee_phone || order.consignee_phone || order.consignee?.phone || "-"}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Alternate Phone</p>
                                <p className="mt-1 leading-relaxed text-slate-700">
                                  {orderAddress?.consignee_alternate_phone || order.consignee_alternate_phone || order.alternate_phone || "-"}
                                </p>
                              </div>
                              <div className="sm:col-span-2 lg:col-span-3">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Delivery Address</p>
                                <p className="mt-1 leading-relaxed text-slate-700">
                                  {getOrderDeliveryAddress(order, orderAddress)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment</p>
                                <span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                                  activeModalTab === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                                }`}>
                                  {order.payment_status || "-"}
                                </span>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Fulfillment</p>
                                <span className="mt-1 inline-flex rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">{order.fulfillment_status || "-"}</span>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tracking IDs</p>
                                <p className="mt-1 break-all text-slate-700">{trackingIds.join(", ") || "-"}</p>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Ekart Status</p>
                                <p className="mt-1 text-slate-700">{ekartStatuses.join(", ") || "-"}</p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Products</p>
                              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{items.length} item{items.length === 1 ? "" : "s"}</span>
                            </div>

                            {items.length > 0 ? items.map((item, index) => {
                              const product = item.product || item.product_details || item.product_info || item;
                              const productName = product.name || product.title || item.product_name || item.product_title || "Unknown Product";
                              const image = getItemImage(item, product);
                              const price = item.price_at_purchase || item.price || item.unit_price || product.price || product.mrp || product.selling_price || "0";
                              const subtotal = item.subtotal || "-";
                              const quantity = item.quantity || item.qty;

                              return (
                                <div key={item.id || item.product_id || index} className="flex gap-3 rounded-xl border border-slate-100 bg-[#fcfcfa] p-3 transition-colors hover:border-emerald-200 sm:p-4">
                                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm">
                                    {image ? (
                                      <>
                                        <img
                                          src={image}
                                          alt={productName}
                                          className="h-full w-full object-contain"
                                          onError={(event) => {
                                            event.currentTarget.classList.add("hidden");
                                            event.currentTarget.nextElementSibling?.classList.remove("hidden");
                                          }}
                                        />
                                        <FaBoxOpen size={24} className="hidden text-gray-300" />
                                      </>
                                    ) : (
                                      <FaBoxOpen size={24} className="text-gray-300" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <h4 className="font-bold leading-tight text-slate-900">{productName}</h4>
                                    <p className="mt-1 text-xs font-medium text-emerald-700">PID: {item.pid || item.product_id || "-"}</p>
                                    <p className="mt-1 text-sm text-slate-700">
                                      ₹{price}{quantity ? ` × ${quantity}` : ""} | Subtotal: ₹{subtotal}
                                    </p>
                                    {(product.description || item.description) && (
                                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                                        {product.description || item.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            }) : (
                              <p className="text-sm text-gray-500">No products found for this order.</p>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 rounded-2xl bg-slate-50 border border-slate-100 border-dashed">
                        <FaBoxOpen className="text-slate-300 text-4xl mb-3" />
                        <p className="text-slate-500 font-medium">
                          No {activeModalTab} orders found for this customer.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerWorkspace() {
  const [activeTab, setActiveTab] = useState("history"); // "history" | "all"
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Excel Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [excelFile, setExcelFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadResult, setUploadResult] = useState(null);
  const [workspaceToast, setWorkspaceToast] = useState(null);
  const fileInputRef = useRef(null);

  const fetchCustomers = useCallback(async (pageToFetch = currentPage, tab = activeTab) => {
    try {
      setLoading(true);
      setError("");

      if (tab === "all") {
        const response = await getExcelImportedCustomers(pageToFetch, itemsPerPage);
        const normalized = normalizeAdminUsers(response);
        setCustomers(normalized.customers);
        setTotalCustomers(normalized.total);
        setHasNext(normalized.hasNext);
        setHasPrevious(normalized.hasPrevious || pageToFetch > 1);
      } else {
        const response = await getCustomerAddressHistory(pageToFetch, itemsPerPage);
        const normalized = normalizeCustomers(response);
        setCustomers(normalized.customers);
        setTotalCustomers(normalized.total);
        setHasNext(normalized.hasNext);
        setHasPrevious(normalized.hasPrevious || pageToFetch > 1);
      }
    } catch (requestError) {
      console.error("Error fetching customers:", requestError);
      setError(
        tab === "all"
          ? "Failed to load uploaded customers. Please try again."
          : "Failed to load customer data. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab, currentPage]);

  useEffect(() => {
    fetchCustomers(currentPage, activeTab);
  }, [fetchCustomers, currentPage, activeTab]);

  const handleTabChange = (nextTab) => {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    setCurrentPage(1);
    setSearchQuery("");
  };

  const handleOpenUploadModal = () => {
    setExcelFile(null);
    setUploadError("");
    setUploadResult(null);
    setWorkspaceToast(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsUploadModalOpen(true);
  };

  const handleCloseUploadModal = () => {
    if (uploading) return;
    setIsUploadModalOpen(false);
    setExcelFile(null);
    setUploadError("");
  };

  const handleFileChange = (e) => {
    setUploadError("");
    setUploadResult(null);
    const file = e.target.files?.[0];
    if (!file) {
      setExcelFile(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setExcelFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setUploadError("Only .xlsx (Excel) files are allowed.");
      return;
    }

    setExcelFile(file);
  };

  const handleUploadExcel = async (e) => {
    e.preventDefault();
    if (!excelFile) {
      setUploadError("Please select a .xlsx Excel file first.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadResult(null);
    setWorkspaceToast(null);

    try {
      const response = await uploadCustomersExcel(excelFile);
      const data = response?.data ?? response;
      const createdCount = Number(data?.created_count) || 0;
      const skippedCount = Number(data?.skipped_count) || 0;
      const errorsList = Array.isArray(data?.errors) ? data.errors : [];

      setUploadResult({
        created_count: createdCount,
        skipped_count: skippedCount,
        errors: errorsList,
        message: data?.message || `${createdCount} customers uploaded successfully.`,
      });

      setExcelFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      // Refresh the "All Customers (Excel)" tab so newly uploaded customers appear immediately
      if (activeTab === "all" && currentPage === 1) {
        await fetchCustomers(1, "all");
      } else {
        setActiveTab("all");
        setCurrentPage(1);
      }

      if (skippedCount === 0 && errorsList.length === 0) {
        setIsUploadModalOpen(false);
        setWorkspaceToast({
          type: "success",
          message: `${createdCount} customers uploaded successfully and updated on the dashboard.`,
        });
      } else if (createdCount > 0) {
        setWorkspaceToast({
          type: "success",
          message: `${createdCount} uploaded, ${skippedCount} skipped. Check the modal for details.`,
        });
      }
    } catch (err) {
      console.error("Excel upload error:", err);
      const data = err?.response?.data;
      if (data && Array.isArray(data.errors)) {
        setUploadResult({
          created_count: Number(data.created_count) || 0,
          skipped_count: Number(data.skipped_count) || data.errors.length,
          errors: data.errors,
          message: data.message || "No new customers could be uploaded.",
        });
      } else {
        setUploadError(formatApiError(err, "Excel upload failed. Please try again."));
      }
    } finally {
      setUploading(false);
    }
  };

  const filteredCustomers = customers.filter((customer) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;

    const searchableValues = [
      customer.customer_name,
      customer.customer_email,
      customer.customer_phone,
      customer.consignee_name,
      customer.consignee_phone,
      customer.drop_pincode,
      customer.pincode,
      customer.role_name,
    ];

    return searchableValues.some((value) => String(value || "").toLowerCase().includes(query));
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const totalPages = Math.max(1, Math.ceil(totalCustomers / itemsPerPage));
  const displayedCustomers = filteredCustomers.length > itemsPerPage
    ? filteredCustomers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage,
      )
    : filteredCustomers;

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
      {workspaceToast && (
        <AlertToast type={workspaceToast.type} message={workspaceToast.message} />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2
            className="text-2xl font-medium text-[--color-eatpur-dark]"
            style={{ fontFamily: "var(--font-display, serif)" }}
          >
            {activeTab === "all" ? "All Customers (Excel Upload)" : "Customer Address History"}
          </h2>
          <p className="mt-1 text-sm text-[--color-eatpur-text-light]">
            {activeTab === "all"
              ? "View all registered and Excel-uploaded customers here."
              : "Manage and view order history, locations, and contact details of customers."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder="Search by name, phone, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm focus:border-eatpur-green-dark focus:outline-none focus:ring-1 focus:ring-eatpur-green-dark"
            />
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>

          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 active:scale-95"
          >
            <FaFileExcel aria-hidden="true" /> Upload Excel
          </button>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="flex gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => handleTabChange("history")}
          className={`pb-3 text-sm font-semibold transition-all ${
            activeTab === "history"
              ? "border-b-2 border-emerald-700 text-emerald-700"
              : "border-b-2 border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          Order History Customers
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("all")}
          className={`pb-3 text-sm font-semibold transition-all ${
            activeTab === "all"
              ? "border-b-2 border-emerald-700 text-emerald-700"
              : "border-b-2 border-transparent text-slate-500 hover:text-slate-700"
          }`}
        >
          All Customers (Excel)
        </button>
      </div>

      <CustomerList
        activeTab={activeTab}
        customers={displayedCustomers}
        loading={loading}
        error={error}
        onRetry={() => fetchCustomers(currentPage, activeTab)}
        currentPage={currentPage}
        totalPages={totalPages}
        hasNext={hasNext}
        hasPrevious={hasPrevious}
        itemsPerPage={itemsPerPage}
        onPageChange={(page) => {
          if (page >= 1 && (!totalPages || page <= totalPages)) {
            setCurrentPage(page);
          }
        }}
      />

      {/* Excel Upload Modal */}
      {isUploadModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-6">
            <form
              onSubmit={handleUploadExcel}
              className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 py-3.5 sm:px-6">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 sm:text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50">
                      <FaFileExcel className="text-emerald-700" />
                    </span>
                    Upload Customers Excel
                  </h3>
                  <p className="ml-10 mt-0.5 text-xs text-slate-500">
                    Bulk add customers directly to the dashboard from an Excel (.xlsx) file
                  </p>
                </div>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleCloseUploadModal}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40"
                  aria-label="Close Excel upload modal"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                

                {uploadError && (
                  <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 break-words">
                    {uploadError}
                  </div>
                )}

                <div
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                    excelFile
                      ? "border-emerald-500 bg-emerald-50/40"
                      : "border-slate-300 bg-slate-50 hover:border-emerald-500"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                  />
                  <FaUpload className="mb-2 text-2xl text-emerald-700" />
                  {excelFile ? (
                    <>
                      <p className="text-sm font-semibold text-slate-900 break-all">
                        {excelFile.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {(excelFile.size / 1024).toFixed(1)} KB — Click to choose a different file
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-slate-700">
                        Click to select a .xlsx file
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Only .xlsx format is supported
                      </p>
                    </>
                  )}
                </div>

                {uploadResult && (
                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-slate-800">{uploadResult.message}</p>
                    <div className="flex flex-wrap gap-3">
                      <span className="font-semibold text-emerald-700">
                        Created: {uploadResult.created_count}
                      </span>
                      <span className="font-semibold text-amber-700">
                        Skipped: {uploadResult.skipped_count}
                      </span>
                    </div>
                    {uploadResult.errors.length > 0 && (
                      <ul className="max-h-36 list-disc space-y-1 overflow-y-auto pl-4 text-red-700">
                        {uploadResult.errors.map((errText, idx) => (
                          <li key={idx}>{errText}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleCloseUploadModal}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={uploading || !excelFile}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <FaUpload />
                  {uploading ? "Uploading..." : "Upload Customers"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}
    </div>
  );
}