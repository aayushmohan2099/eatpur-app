// src/pages/Admin/Admin/OrderComps/AllOrders.jsx
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  getAdminOrders,
  getSmsTemplates,
  getWhatsappTemplates,
  sendBulkSms,
  sendWhatsappMessage,
} from "../../../../api/shop";
import { generateLabels } from "../../../../api/logistics";
import EatpurTable from "../UniComps/Table";
import Badge from "../UniComps/Badge";
import MagicButton from "../UniComps/MagicButton";
import AlertToast from "../UniComps/AlertToast";
import DispatchOrder from "./DispatchOrder";
import OrderTimeline from "./OrderTimeline";
import DownloadInvoice from "../../../User/Components/InvoiceComps/DownloadInvoice";
import OrderHeader from "./OrderHeader";
import { createPrintLabel } from "./createPrintLabel";
import { getSmsTemplateVariables, renderSmsPreview } from "../smsTemplateConfig";
import { FaCircleInfo } from "react-icons/fa6";
import {
  FaEnvelope,
  FaWhatsapp,
  FaSms,
  FaTimes,
  FaCheckCircle,
} from "react-icons/fa";

const MAX_BULK_SMS_RECIPIENTS = 500;

// Helper component for info tooltips
const InfoTooltip = ({ content }) => (
  <div className="group relative inline-flex items-center justify-center ml-1.5 cursor-help z-20">
    <FaCircleInfo className="text-slate-400 hover:text-slate-600 transition-colors text-xs" />
    <div className="pointer-events-none absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-64 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white text-[11px] p-3 rounded-lg shadow-xl text-left whitespace-pre-line leading-relaxed border border-slate-700">
      {content}
      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800"></div>
    </div>
  </div>
);

const normalizeWhatsappPhone = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  return "";
};

const normalizeCustomerPhone = (phone = "") => {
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

const getOrderCustomerName = (order) => {
  const customer = order?.customer || order;
  const phone = normalizeCustomerPhone(
    order?.customer_phone ||
      order?.phone ||
      order?.consignee_phone ||
    customer?.customer_phone ||
    customer?.mobile ||
    customer?.phone,
  );
  const addresses = [
    ...(Array.isArray(customer?.addresses) ? customer.addresses : []),
    order?.shipping_address,
    order?.delivery_address,
  ].filter(Boolean);
  const matchingAddress = addresses.find(
    (address) =>
      normalizeCustomerPhone(address?.consignee_phone) === phone &&
      String(address?.consignee_name || "").trim(),
  );
  const candidates = [
    order?.customer_name,
    customer?.user_name,
    customer?.username,
    customer?.name,
    matchingAddress?.consignee_name,
    order?.consignee_name,
    customer?.consignee_name,
    ...addresses.map((address) => address?.consignee_name),
  ];

  for (const candidate of candidates) {
    const name = String(candidate || "").trim();
    if (!name || normalizeCustomerPhone(name)) continue;
    return name.split(/[,;]/)[0].trim() || "Customer";
  }

  return "Customer";
};

const replaceRecipientPlaceholders = (value, recipient) =>
  String(value ?? "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replaceAll("{name}", recipient?.user_name || "Customer")
    .replaceAll("{order_id}", String(recipient?.order?.id ?? ""))
    .replaceAll("{amount}", String(recipient?.order?.total_amount ?? ""));

// Resolve template parameters with recipient-specific placeholders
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

// Resolve dynamic placeholders inside saved template buttons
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
    return JSON.stringify(data);
  }
  return err?.message || fallback;
};

export default function AllOrders({
  defaultPaymentStatus = "",
  defaultFulfillmentStatus = "",
  defaultIsReturned = "",
  title = "All Orders",
  subtitle = "Complete list of customer orders across all statuses.",
}) {
  const PAGE_SIZE = 10;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState(defaultPaymentStatus);
  const [fulfillmentFilter, setFulfillmentFilter] = useState(
    defaultFulfillmentStatus,
  );
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Dispatch Modal State
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [selectedOrderForDispatch, setSelectedOrderForDispatch] =
    useState(null);

  // Timeline Modal State
  const [isTimelineModalOpen, setIsTimelineModalOpen] = useState(false);
  const [selectedOrderForTimeline, setSelectedOrderForTimeline] =
    useState(null);
  const [selectedOrders, setSelectedOrders] = useState({});

  // Direct WhatsApp API Modal State
  const [isWhatsappModalOpen, setIsWhatsappModalOpen] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [copyCodeOverride, setCopyCodeOverride] = useState("");
  const [waError, setWaError] = useState("");
  const [waSending, setWaSending] = useState(false);
  const [waProgress, setWaProgress] = useState({ current: 0, total: 0 });
  const [waResults, setWaResults] = useState([]);
  const [waToast, setWaToast] = useState(null);

  // Bulk SMS Modal State
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [smsTemplates, setSmsTemplates] = useState([]);
  const [smsTemplatesLoading, setSmsTemplatesLoading] = useState(false);
  const [selectedSmsTemplateId, setSelectedSmsTemplateId] = useState(null);
  const [smsError, setSmsError] = useState("");
  const [smsToast, setSmsToast] = useState(null);
  const [smsSending, setSmsSending] = useState(false);
  const [smsProgress, setSmsProgress] = useState({ current: 0, total: 0 });

  const fetchOrders = async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
        search,
        payment_status: paymentFilter,
        fulfillment_status: fulfillmentFilter,
        is_returned: defaultIsReturned,
        date_from: dateFrom,
        date_to: dateTo,
      };
      const response = await getAdminOrders(params);
      const getPageData = (res) => {
        const data = res?.data ?? res;
        return {
          results: Array.isArray(data) ? data : data?.results || [],
          count: data?.count ?? res?.count,
        };
      };

      const pageData = getPageData(response);
      const totalCount = Number(pageData.count) || pageData.results.length;
      setOrders(pageData.results);
      setTotalRecords(totalCount);
      setTotalPages(Math.max(1, Math.ceil(totalCount / PAGE_SIZE)));
    } catch (err) {
      console.error(err);
      if (page > 1) {
        setCurrentPage(1);
        return;
      }
      setError("Failed to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Reset to defaults if props change (e.g. tab switching)
    setPaymentFilter(defaultPaymentStatus);
    setFulfillmentFilter(defaultFulfillmentStatus);
    setSearch("");
    setCurrentPage(1);
  }, [defaultPaymentStatus, defaultFulfillmentStatus, defaultIsReturned]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchOrders(currentPage);
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [
    search,
    paymentFilter,
    fulfillmentFilter,
    currentPage,
    defaultIsReturned,
    dateFrom,
    dateTo,
  ]);

  // Logistics actions
  const openDispatchModal = (order) => {
    setSelectedOrderForDispatch(order);
    setIsDispatchModalOpen(true);
  };

  const handlePrintLabel = async (trackingIds) => {
    if (!trackingIds || trackingIds.length === 0) return;

    setActionLoading(true);
    try {
      const res = await generateLabels(trackingIds);
      const responseData = res?.data || res;
      const labels =
        responseData?.data ||
        responseData?.labels ||
        (Array.isArray(responseData) ? responseData : []);

      if (!labels.length) {
        throw new Error("No label data was returned by Ekart.");
      }

      // Print each generated label sequentially
      labels.forEach((label, index) => {
        setTimeout(() => {
          createPrintLabel(label);
        }, index * 500);
      });
    } catch (err) {
      console.error("Print label error:", err);
      alert(err.message || "Failed to generate labels.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleOrderSelection = (order, isSelected) => {
    setSelectedOrders((current) => {
      const next = { ...current };
      const orderKey = String(order.id);
      if (isSelected) next[orderKey] = order;
      else delete next[orderKey];
      return next;
    });
  };

  const handleToggleVisibleOrders = (visibleOrders, isSelected) => {
    setSelectedOrders((current) => {
      const next = { ...current };
      visibleOrders.forEach((order) => {
        const orderKey = String(order.id);
        if (isSelected) next[orderKey] = order;
        else delete next[orderKey];
      });
      return next;
    });
  };

  const selectedOrderList = Object.values(selectedOrders);
  const selectedEmails = [
    ...new Set(
      selectedOrderList
        .map(
          (order) =>
            order.customer_email || order.consignee_email || order.email,
        )
        .filter(Boolean),
    ),
  ];

  // Deduplicate selected WhatsApp recipients by normalized phone number
  const selectedWhatsappRecipients = Object.values(
    selectedOrderList.reduce((acc, order) => {
      const destination = normalizeWhatsappPhone(
        order.customer_phone || order.consignee_phone || order.phone || "",
      );
      if (destination && !acc[destination]) {
        acc[destination] = {
          destination,
          user_name: order.customer_name || order.consignee_name || "Customer",
          order,
        };
      }
      return acc;
    }, {}),
  );

  const selectedSmsRecipients = Object.values(
    selectedOrderList.reduce((acc, order) => {
      const customer = order.customer || {};
      const mobile = normalizeCustomerPhone(
        order.customer_phone ||
          order.consignee_phone ||
          order.phone ||
          customer.mobile ||
          customer.phone,
      );
      if (mobile && !acc[mobile]) {
        acc[mobile] = {
          mobile,
          user_name: getOrderCustomerName(order),
        };
      }
      return acc;
    }, {}),
  );

  const getSmsTemplateId = (template) =>
    template?.id ?? template?.purpose ?? template?.name;
  const getSmsTemplateBody = (template) =>
    template?.message_body ?? template?.body ?? "";
  const selectedSmsTemplate = smsTemplates.find(
    (template) => getSmsTemplateId(template) === selectedSmsTemplateId,
  );

  const handleOpenSmsModal = async () => {
    if (!selectedSmsRecipients.length) return;
    setSmsError("");
    setSmsToast(null);
    setSelectedSmsTemplateId(null);
    setIsSmsModalOpen(true);
    setSmsTemplatesLoading(true);

    try {
      const response = await getSmsTemplates();
      const data = response?.data ?? response;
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
      setSelectedSmsTemplateId(
        getSmsTemplateId(templates[0]) ?? null,
      );
    } catch (err) {
      console.error("Failed to load SMS templates:", err);
      setSmsTemplates([]);
      setSelectedSmsTemplateId(null);
      setSmsError(formatApiError(err, "Failed to load SMS templates."));
    } finally {
      setSmsTemplatesLoading(false);
    }
  };

  const handleSendBulkSms = async () => {
    if (!selectedSmsRecipients.length || !selectedSmsTemplate) return;
    if (selectedSmsRecipients.length > MAX_BULK_SMS_RECIPIENTS) {
      setSmsError(
        `You can send SMS to a maximum of ${MAX_BULK_SMS_RECIPIENTS} customers at a time.`,
      );
      return;
    }

    setSmsError("");
    setSmsToast(null);
    setSmsSending(true);
    setSmsProgress({ current: 0, total: selectedSmsRecipients.length });

    let submitted = 0;
    const failures = [];

    try {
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

        try {
          const response = await sendBulkSms({
            purpose: selectedSmsTemplate.purpose || selectedSmsTemplate.name,
            mobile_numbers: [recipient.mobile],
            variables,
          });
          const data = response?.data ?? response;
          if (data?.status !== "SENT" || Number(data?.total_recipients) !== 1) {
            throw new Error(
              data?.detail || `SMS was not confirmed for ${recipient.user_name}.`,
            );
          }
          submitted += 1;
        } catch (err) {
          failures.push({
            name: recipient.user_name,
            mobile: recipient.mobile,
            message: formatApiError(err, "Request failed"),
          });
        }

        setSmsProgress({ current: index + 1, total: selectedSmsRecipients.length });
      }
    } finally {
      setSmsSending(false);
    }

    if (failures.length > 0) {
      setSmsError(
        `Some SMS messages could not be submitted:\n${failures
          .map(({ name, mobile, message }) => `${name} (${mobile}): ${message}`)
          .join("\n")}`,
      );
    }
    setSmsToast({
      type: failures.length === 0 ? "success" : "error",
      message: `SMS submitted to ${submitted}; failed for ${failures.length}.`,
    });
  };

  const handleBulkEmail = () => {
    if (!selectedEmails.length) return;
    const subject = encodeURIComponent("Regarding your EatPur order");
    const recipients = encodeURIComponent(selectedEmails.join(","));
    window.open(
      `https://mail.google.com/mail/?view=cm&fs=1&to=${recipients}&su=${subject}`,
      "_blank",
      "noopener,noreferrer",
    );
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

  // Send selected template directly to all recipients without extra inputs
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
    setWaToast(null);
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
    setWaToast({
      type: failed === 0 ? "success" : "error",
      message: `WhatsApp batch complete — Submitted: ${sent}, Failed: ${failed}`,
    });
  };

  const getPaymentBadgeType = (status) => {
    switch (status) {
      case "PAID":
        return "success";
      case "PENDING":
        return "warning";
      case "FAILED":
        return "error";
      default:
        return "default";
    }
  };

  const getFulfillmentBadgeType = (status) => {
    switch (status) {
      case "DELIVERED":
        return "success";
      case "PROCESSING":
        return "info";
      case "SHIPPED":
        return "eatpur";
      case "UNFULFILLED":
        return "warning";
      case "CANCELLED":
        return "error";
      default:
        return "default";
    }
  };

  const columns = [
    { header: "Order Info", accessor: "orderDetails" },
    { header: "Customer", accessor: "customerDetails" },
    { header: "Amount", accessor: "amountDetails" },
    { header: "Payment", accessor: "paymentBadge" },
    { header: "Fulfillment", accessor: "fulfillmentBadge" },
    { header: "Logistics Action", accessor: "actions" },
  ];

  const formattedData = orders.map((order, index) => {
    const hasTracking = order.tracking_ids && order.tracking_ids.length > 0;

    return {
      ...order,
      rowNumber: (currentPage - 1) * PAGE_SIZE + index + 1,
      orderDetails: (
        <div className="flex flex-col">
          <span className="font-bold text-[--color-eatpur-dark]">
            #ORD-{order.id}
          </span>
          <span className="text-xs text-slate-500">
            {new Date(order.order_date).toLocaleDateString()}
          </span>
          {hasTracking && (
            <span className="text-[10px] font-mono text-slate-400 mt-1">
              TRK: {order.tracking_ids[0]}
            </span>
          )}
        </div>
      ),
      customerDetails: (
        <div className="flex flex-col">
          <span className="font-medium text-slate-800">
            {getOrderCustomerName(order)}
          </span>
          <span className="text-xs text-slate-500">{order.customer_phone}</span>
        </div>
      ),
      amountDetails: (
        <span className="font-bold text-[--color-eatpur-green-dark]">
          ₹{order.total_amount}
        </span>
      ),
      paymentBadge: (
        <Badge
          text={order.payment_status}
          type={getPaymentBadgeType(order.payment_status)}
        />
      ),
      fulfillmentBadge: (
        <div className="flex flex-col gap-1 items-start">
          <Badge
            text={
              order.fulfillment_status === "SHIPPED"
                ? "Ready for Pickup"
                : order.fulfillment_status.replace("_", " ")
            }
            type={getFulfillmentBadgeType(order.fulfillment_status)}
          />
          {order.ekart_statuses && order.ekart_statuses[0] && (
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
              {order.ekart_statuses[0]}
            </span>
          )}
        </div>
      ),
      actions: (
        <div className="flex flex-col gap-2">
          {order.payment_status === "PAID" &&
            order.fulfillment_status === "UNFULFILLED" && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openDispatchModal(order);
                }}
                disabled={actionLoading}
                className="inline-flex w-fit max-w-full items-center justify-center whitespace-nowrap text-xs font-bold uppercase tracking-wider bg-eatpur-green-dark text-white px-3 py-1.5 rounded hover:bg-[--color-eatpur-dark] transition-colors disabled:opacity-50"
              >
                Dispatch Order
              </button>
            )}
          <div className="flex items-center gap-2">
            {hasTracking &&
              order.fulfillment_status !== "DELIVERED" &&
              order.fulfillment_status !== "CANCELLED" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrintLabel(order.tracking_ids);
                  }}
                  disabled={actionLoading}
                  className="text-xs font-bold uppercase tracking-wider bg-slate-800 text-white px-3 py-1.5 rounded hover:bg-black transition-colors disabled:opacity-50"
                >
                  Print Label
                </button>
              )}
            {order.payment_status === "PAID" && (
              <DownloadInvoice
                orderId={order.id}
                invoiceNumber={order.invoice_number}
                buttonLabel="Download Invoice"
                onClick={(e) => e.stopPropagation()}
                className="text-xs font-bold uppercase tracking-wider bg-slate-200 text-slate-800 px-3 py-1.5 rounded hover:bg-slate-300 transition-colors disabled:opacity-50"
              />
            )}
          </div>
        </div>
      ),
    };
  });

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
  const firstSmsRecipient = selectedSmsRecipients[0] || null;
  const renderedSmsPreview = renderSmsPreview(
    getSmsTemplateBody(selectedSmsTemplate),
    getSmsTemplateVariables(selectedSmsTemplate, firstSmsRecipient?.user_name),
  );
  const isLocalImageUrl = /https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/i.test(
    selectedTemplate?.image_url || "",
  );

  return (
    <div className="space-y-6">
      {/* 1. Header with Stats & Animation */}
      <OrderHeader />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2
            className="text-2xl font-medium text-[--color-eatpur-dark]"
            style={{ fontFamily: "var(--font-display, serif)" }}
          >
            {title}
          </h2>
          <p className="text-sm text-[--color-eatpur-text-light] mt-1">
            {subtitle}
          </p>
        </div>
      </div>

      {error && <AlertToast type="error" message={error} />}
      {waToast && <AlertToast type={waToast.type} message={waToast.message} />}

      {/* Toolbar */}
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex flex-col">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[--color-eatpur-green-dark]"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-white border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[--color-eatpur-green-dark]"
            />
          </div>

          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
                setCurrentPage(1);
              }}
              className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-[--color-eatpur-dark] transition-colors"
            >
              Clear Dates
            </button>
          )}
        </div>

        <input
          type="text"
          placeholder="Search Order ID, Email, Phone..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          className="bg-white border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[--color-eatpur-green-dark] w-full md:w-64"
        />

        <div className="flex gap-4">
          {!defaultPaymentStatus && (
            <div className="flex flex-col">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center">
                Payment
                <InfoTooltip
                  content="PAID: Money successfully transferred.&#10;PENDING: Paid but confirmation pending from RazorPay.&#10;FAILED: Ordered but cancelled/failed payment."
                />
              </label>
              <select
                value={paymentFilter}
                onChange={(e) => {
                  setPaymentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none"
              >
                <option value="">All Payments</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed / Unpaid</option>
              </select>
            </div>
          )}

          {!defaultFulfillmentStatus && (
            <div className="flex flex-col">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center">
                Fulfillment
                <InfoTooltip
                  content="UNFULFILLED: Paid but NOT dispatched.&#10;PROCESSING: Paid & dispatched but not confirmed by EKART.&#10;READY FOR PICKUP: Label generated, courier approaching.&#10;DELIVERED: Package delivery successful.&#10;CANCELLED: Cancelled by Seller in Admin Panel."
                />
              </label>
              <select
                value={fulfillmentFilter}
                onChange={(e) => {
                  setFulfillmentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none"
              >
                <option value="">All Fulfillment</option>
                <option value="UNFULFILLED">Unfulfilled</option>
                <option value="PROCESSING">Processing</option>
                <option value="SHIPPED">Ready for Pickup</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-slate-100 rounded-xl"></div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {selectedOrderList.length > 0 && (
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-slate-700">
                {selectedOrderList.length} order
                {selectedOrderList.length === 1 ? "" : "s"} selected (
                {selectedWhatsappRecipients.length} unique WhatsApp number
                {selectedWhatsappRecipients.length === 1 ? "" : "s"})
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={handleOpenWhatsappModal}
                  disabled={!selectedWhatsappRecipients.length || waSending}
                  className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaWhatsapp aria-hidden="true" /> Send to WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleOpenSmsModal}
                  disabled={
                    !selectedSmsRecipients.length ||
                    smsSending ||
                    smsTemplatesLoading
                  }
                  className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaSms aria-hidden="true" /> Send Bulk SMS
                </button>
                <button
                  type="button"
                  onClick={handleBulkEmail}
                  disabled={!selectedEmails.length}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FaEnvelope aria-hidden="true" /> Send to Email
                </button>
              </div>
            </div>
          )}

          <EatpurTable
            columns={columns}
            data={formattedData}
            showActions={true}
            selectable
            selectedIds={Object.keys(selectedOrders)}
            onToggleRow={handleToggleOrderSelection}
            onToggleAll={handleToggleVisibleOrders}
            onRowClick={(order) => {
              setSelectedOrderForTimeline(order);
              setIsTimelineModalOpen(true);
            }}
            onViewClick={(order) => {
              setSelectedOrderForTimeline(order);
              setIsTimelineModalOpen(true);
            }}
          />

          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white px-6 py-4 rounded-xl border border-slate-100">
              <span className="text-sm text-slate-500">
                Page{" "}
                <span className="font-bold text-slate-800">{currentPage}</span>{" "}
                of {totalPages} ({totalRecords} orders)
              </span>
              <div className="flex gap-3">
                <MagicButton
                  variant="eatpur"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                >
                  Prev
                </MagicButton>
                <MagicButton
                  variant="eatpur"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                >
                  Next
                </MagicButton>
              </div>
            </div>
          )}
        </div>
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

              {/* Saved Templates List */}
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

              {/* Selected Template Warnings and Preview */}
              {selectedTemplate && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  

                  {selectedTemplate.status === "REJECTED" && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      This template is marked <strong>REJECTED</strong>. Sending
                      via Combirds is likely to fail.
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

              {/* Progress and Results */}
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
                {smsToast && (
                  <div
                    role="status"
                    className={`rounded-md border px-3 py-2 text-xs ${
                      smsToast.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {smsToast.message}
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
                            disabled={smsSending}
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

      {/* Dispatch Modal Overlay */}
      <DispatchOrder
        isOpen={isDispatchModalOpen}
        onClose={() => setIsDispatchModalOpen(false)}
        order={selectedOrderForDispatch}
        onSuccess={() => {
          setIsDispatchModalOpen(false);
          fetchOrders(currentPage);
        }}
      />

      {/* Timeline Modal Overlay */}
      <OrderTimeline
        isOpen={isTimelineModalOpen}
        onClose={() => setIsTimelineModalOpen(false)}
        orderId={selectedOrderForTimeline?.id}
        order={selectedOrderForTimeline}
      />
    </div>
  );
}