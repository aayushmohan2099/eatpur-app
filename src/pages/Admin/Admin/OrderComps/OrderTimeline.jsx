// src\pages\Admin\Admin\OrderComps\OrderTimeline.jsx
import React, { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import Modal from "../UniComps/Modal";
import MagicButton from "../UniComps/MagicButton";
import {
  getAdminOrderTimeline,
  getCustomerAddressHistory,
} from "../../../../api/shop";
import {
  FaBoxOpen,
  FaCreditCard,
  FaTruckFast,
  FaLocationDot,
  FaCircleCheck,
  FaCircleXmark,
  FaClockRotateLeft,
  FaClock,
  FaTag,
  FaTriangleExclamation,
  FaCopy,
  FaCheck,
} from "react-icons/fa6";
import { FaPhoneAlt } from "react-icons/fa";

export default function OrderTimeline({ isOpen, onClose, orderId, order }) {
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [customerAddress, setCustomerAddress] = useState(null);
  const [copiedAddress, setCopiedAddress] = useState(false);

  const fetchTimeline = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminOrderTimeline(orderId);
      const data = res.data || res;
      setTimeline(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError("Failed to load timeline. The order might not exist.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  const fetchCustomerAddress = useCallback(async () => {
    try {
      const response = await getCustomerAddressHistory(1, 100);
      const payload = response?.data ?? response;
      const records = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.results)
          ? payload.results
          : Array.isArray(payload?.data?.results)
            ? payload.data.results
            : Array.isArray(payload?.data)
              ? payload.data
              : [];

      const orderPhone = String(
        order?.customer_phone || order?.consignee_phone || order?.phone || ""
      ).replace(/\D/g, "");
      const orderEmail = String(
        order?.customer_email || order?.consignee_email || order?.email || ""
      ).toLowerCase();
      const orderIdString = String(orderId);

      const matchingRecord = records.find((record) => {
        const addresses = Array.isArray(record.addresses)
          ? record.addresses
          : [];
        const recordOrderIds = [
          ...(Array.isArray(record.order_ids) ? record.order_ids : []),
          ...addresses.flatMap((address) =>
            Array.isArray(address.order_ids) ? address.order_ids : []
          ),
          record.order_id,
          record.sale_order_id,
          record.order,
        ]
          .filter((id) => id !== undefined && id !== null)
          .map((id) => String(id?.id ?? id?.order_id ?? id));

        const recordPhone = String(
          record.customer_phone || record.consignee_phone || record.phone || ""
        ).replace(/\D/g, "");
        const recordEmail = String(
          record.customer_email || record.consignee_email || record.email || ""
        ).toLowerCase();

        return (
          recordOrderIds.includes(orderIdString) ||
          addresses.some(
            (address) =>
              Array.isArray(address.order_ids) &&
              address.order_ids.some(
                (id) => String(id?.id ?? id?.order_id ?? id) === orderIdString
              )
          ) ||
          (orderPhone && recordPhone === orderPhone) ||
          (orderEmail && recordEmail === orderEmail)
        );
      });

      const matchingAddress = matchingRecord?.addresses?.find(
        (address) =>
          Array.isArray(address.order_ids) &&
          address.order_ids.some(
            (id) => String(id?.id ?? id?.order_id ?? id) === orderIdString
          )
      );

      setCustomerAddress(
        matchingRecord
          ? {
              ...matchingRecord,
              ...matchingAddress,
              customer_id: matchingRecord.customer_id ?? matchingRecord.id,
            }
          : null
      );
    } catch (addressError) {
      console.error("Failed to load customer address history:", addressError);
      setCustomerAddress(null);
    }
  }, [order, orderId]);

  useEffect(() => {
    if (isOpen && orderId) {
      fetchTimeline();
      fetchCustomerAddress();
    } else {
      setTimeline([]);
      setCustomerAddress(null);
      setCopiedAddress(false);
    }
  }, [isOpen, orderId, fetchTimeline, fetchCustomerAddress]);

  const getStatusMeta = (status) => {
    const s = String(status || "").toLowerCase();
    if (
      s.includes("paid") ||
      s.includes("success") ||
      s.includes("delivered") ||
      s.includes("completed") ||
      s.includes("fulfilled")
    ) {
      return {
        pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        dot: "bg-emerald-500",
      };
    }
    if (
      s.includes("fail") ||
      s.includes("cancel") ||
      s.includes("rto") ||
      s.includes("return") ||
      s.includes("refund")
    ) {
      return {
        pill: "bg-rose-50 text-rose-700 border-rose-200/80",
        dot: "bg-rose-500",
      };
    }
    if (
      s.includes("ship") ||
      s.includes("transit") ||
      s.includes("dispatch") ||
      s.includes("processing")
    ) {
      return {
        pill: "bg-blue-50 text-blue-700 border-blue-200/80",
        dot: "bg-blue-500",
      };
    }
    if (
      s.includes("pending") ||
      s.includes("unpaid") ||
      s.includes("unfulfilled") ||
      s.includes("initiated") ||
      s.includes("cod")
    ) {
      return {
        pill: "bg-amber-50 text-amber-800 border-amber-200/80",
        dot: "bg-amber-500",
      };
    }
    return {
      pill: "bg-stone-100 text-stone-700 border-stone-200",
      dot: "bg-stone-400",
    };
  };

  const getStageConfig = (stage = "", title = "") => {
    const s = String(stage).toUpperCase();
    const t = String(title).toLowerCase();

    if (s === "ORDER_PLACED") {
      return {
        icon: <FaBoxOpen />,
        node: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      };
    }
    if (s === "PAYMENT_SUCCESS") {
      return {
        icon: <FaCreditCard />,
        node: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      };
    }
    if (
      s.includes("PAYMENT_INITIATED") ||
      s.includes("PAYMENT_PENDING") ||
      t.includes("initiated")
    ) {
      return {
        icon: <FaClock />,
        node: "bg-amber-50 text-amber-700 ring-amber-200",
      };
    }
    if (s === "PAYMENT_FAILED") {
      return {
        icon: <FaCircleXmark />,
        node: "bg-rose-50 text-rose-600 ring-rose-200",
      };
    }
    if (s === "SHIPMENT_CREATED") {
      return {
        icon: <FaTruckFast />,
        node: "bg-blue-50 text-blue-700 ring-blue-200",
      };
    }
    if (s === "TRANSIT_EVENT") {
      if (t.includes("delivered")) {
        return {
          icon: <FaCircleCheck />,
          node: "bg-emerald-50 text-emerald-700 ring-emerald-200",
        };
      }
      if (t.includes("rto") || t.includes("returned")) {
        return {
          icon: <FaClockRotateLeft />,
          node: "bg-rose-50 text-rose-600 ring-rose-200",
        };
      }
      return {
        icon: <FaLocationDot />,
        node: "bg-amber-50 text-amber-700 ring-amber-200",
      };
    }
    return {
      icon: <FaCircleCheck />,
      node: "bg-stone-100 text-stone-600 ring-stone-200",
    };
  };

  if (!isOpen) return null;

  const fixCurrencyEncoding = (text) => {
    if (!text || typeof text !== "string") return text;
    return text
      .replace(/\u00e2\u0082\u00b9/g, "₹")
      .replace(/â‚¹/g, "₹")
      .replace(/â[\u0080-\u009f\ufffd]?¹/g, "₹");
  };

  const formatAmount = (value) => {
    const num = Number(value);
    if (Number.isNaN(num)) return value ?? "0.00";
    return num.toLocaleString("en-IN", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
  };

  const formatLabel = (text) => {
    if (!text || typeof text !== "string") return "";
    return text
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .replace(/\b(Rto|Cod|Upi|Otp|Awb|Id)\b/g, (w) => w.toUpperCase());
  };

  const consigneeName =
    order?.consignee_name ||
    order?.shipping_address?.consignee_name ||
    order?.delivery_address?.consignee_name ||
    customerAddress?.consignee_name ||
    order?.customer_name ||
    order?.customer?.name ||
    "Not provided";

  const customerPhone =
    order?.consignee_phone ||
    order?.shipping_address?.consignee_phone ||
    order?.delivery_address?.consignee_phone ||
    customerAddress?.consignee_phone ||
    order?.customer_phone ||
    order?.phone ||
    order?.customer?.phone ||
    "";

  const consigneeAlternatePhone =
    order?.consignee_alternate_phone ||
    order?.alternative_phone ||
    order?.alternate_phone ||
    order?.shipping_address?.consignee_alternate_phone ||
    order?.delivery_address?.consignee_alternate_phone ||
    customerAddress?.consignee_alternate_phone ||
    customerAddress?.alternative_phone ||
    "";

  const couponcode =
    order?.coupon_code ||
    order?.coupon?.coupon_code ||
    order?.coupon?.code ||
    order?.discount_code ||
    "";

  const orderItems =
    order?.items ||
    order?.order_items ||
    order?.line_items ||
    order?.products ||
    [];

  const address = [
    order?.drop_location ||
      order?.street_address ||
      order?.address_line ||
      order?.address ||
      customerAddress?.drop_location ||
      customerAddress?.street_address ||
      customerAddress?.address_line,
    order?.drop_city ||
      order?.city ||
      customerAddress?.drop_city ||
      customerAddress?.city,
    order?.drop_state ||
      order?.state ||
      customerAddress?.drop_state ||
      customerAddress?.state,
    order?.drop_pincode ||
      order?.pincode ||
      customerAddress?.drop_pincode ||
      customerAddress?.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const totalAmount = order?.total_amount ?? order?.total ?? 0;
  const formattedOrderDate = order?.order_date
    ? new Date(order.order_date).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not provided";

  const paymentMeta = getStatusMeta(order?.payment_status);
  const fulfillmentMeta = getStatusMeta(order?.fulfillment_status);

  const initials = consigneeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const handleCopyAddress = () => {
    if (!address) return;
    navigator.clipboard?.writeText(address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 1800);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-4xl"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="font-sans text-xs text-stone-400">
            {timeline.length > 0
              ? `${timeline.length} timeline update${timeline.length > 1 ? "s" : ""}`
              : "No updates recorded"}
          </span>
          <MagicButton variant="neutral" onClick={onClose}>
            Close
          </MagicButton>
        </div>
      }
    >
      <div className="font-sans flex flex-col gap-5">
        {/* Green Centered Header */}
        <header className="rounded-xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-800 px-6 py-5 text-center text-white shadow-sm">
          <h2 className="font-sans text-xl font-bold tracking-tight text-white">
            Order #ORD-{orderId}
          </h2>
          <p className="mt-1 text-sm text-emerald-100/95">
            Order summary, delivery details, and shipment journey.
          </p>
        </header>

        {/* Scrollable Content Body */}
        <div className="max-h-[calc(100dvh-18rem)] space-y-5 overflow-y-auto custom-scrollbar pr-1">
          {/* Clean Light Summary Strip */}
          <section className="rounded-xl border border-stone-200/90 bg-stone-50/70 px-5 py-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                  Total Amount
                </p>
                <p className="mt-1 text-xl font-bold tracking-tight text-stone-900 tabular-nums">
                  ₹{formatAmount(totalAmount)}
                </p>
                {couponcode && (
                  <span className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <FaTag className="text-[9px]" />
                    Coupon-Code: {couponcode}
                  </span>
                )}
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                  Placed On
                </p>
                <p className="mt-1.5 text-sm font-medium text-stone-800">
                  {formattedOrderDate}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                  Payment
                </p>
                <div className="mt-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${paymentMeta.pill}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${paymentMeta.dot}`}
                    />
                    {formatLabel(order?.payment_status || "Pending")}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-stone-400">
                  Fulfillment
                </p>
                <div className="mt-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${fulfillmentMeta.pill}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${fulfillmentMeta.dot}`}
                    />
                    {formatLabel(order?.fulfillment_status || "Unfulfilled")}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Main 2-Column Content */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Column: Customer & Items */}
            <div className="space-y-5 lg:col-span-5">
              {/* Delivery Card */}
              <section className="rounded-xl border border-stone-200/90 bg-white">
                <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Delivery Details
                  </h3>
                  {address && (
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-800"
                    >
                      {copiedAddress ? (
                        <>
                          <FaCheck className="text-[10px] text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <FaCopy className="text-[10px]" />
                          <span>Copy address</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="divide-y divide-stone-100 px-4">
                  {/* Consignee */}
                  <div className="flex items-center gap-3 py-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200/70">
                      {initials || "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-stone-400">Consignee</p>
                      <p className="truncate text-sm font-semibold text-stone-900">
                        {consigneeName}
                      </p>
                    </div>
                  </div>

                  {/* Phones */}
                  <div className="grid grid-cols-2 gap-3 py-3.5 text-sm">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[11px] text-stone-400">
                        <FaPhoneAlt className="text-[9px] text-emerald-600" />
                        Primary
                      </p>
                      {customerPhone ? (
                        <a
                          href={`tel:${customerPhone}`}
                          className="mt-0.5 block truncate font-medium text-stone-800 transition-colors hover:text-emerald-700 tabular-nums"
                        >
                          {customerPhone}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-xs text-stone-400">
                          Not provided
                        </p>
                      )}
                    </div>

                    <div className="min-w-0 border-l border-stone-100 pl-3">
                      <p className="text-[11px] text-stone-400">Alternate</p>
                      {consigneeAlternatePhone ? (
                        <a
                          href={`tel:${consigneeAlternatePhone}`}
                          className="mt-0.5 block truncate font-medium text-stone-800 transition-colors hover:text-emerald-700 tabular-nums"
                        >
                          {consigneeAlternatePhone}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-xs text-stone-400">—</p>
                      )}
                    </div>
                  </div>

                  {/* Shipping Address */}
                  <div className="py-3.5">
                    <p className="flex items-center gap-1.5 text-[11px] text-stone-400">
                      <FaLocationDot className="text-[10px] text-stone-400" />
                      Shipping Address
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-stone-700">
                      {address || "Not provided"}
                    </p>
                  </div>
                </div>
              </section>

              {/* Order Items Card */}
              <section className="rounded-xl border border-stone-200/90 bg-white">
                <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Items Ordered
                  </h3>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                    {Array.isArray(orderItems) ? orderItems.length : 0}
                  </span>
                </div>

                {Array.isArray(orderItems) && orderItems.length > 0 ? (
                  <div className="divide-y divide-stone-100 px-4">
                    {orderItems.map((item, index) => {
                      const product =
                        item?.product || item?.product_details || item;
                      const productName =
                        product?.name ||
                        product?.title ||
                        item?.product_name ||
                        "Product";
                      const quantity = Number(item?.quantity ?? item?.qty ?? 1);
                      const unitPrice =
                        item?.price_at_purchase ??
                        item?.unit_price ??
                        item?.price ??
                        product?.selling_price ??
                        product?.price;
                      const lineTotal =
                        unitPrice != null && !Number.isNaN(Number(unitPrice))
                          ? Number(unitPrice) * quantity
                          : null;

                      return (
                        <div
                          key={item?.id ?? item?.product_id ?? index}
                          className="flex items-start justify-between gap-3 py-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium leading-snug text-stone-900">
                              {productName}
                            </p>
                            <p className="mt-1 text-xs text-stone-500 tabular-nums">
                              Qty {quantity}
                              {unitPrice != null &&
                                ` × ₹${formatAmount(unitPrice)}`}
                              {item?.product_id != null && (
                                <span className="ml-2 text-stone-400">
                                  #{item.product_id}
                                </span>
                              )}
                            </p>
                          </div>
                          {lineTotal != null && (
                            <p className="shrink-0 text-sm font-semibold text-stone-900 tabular-nums">
                              ₹{formatAmount(lineTotal)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-4 py-5 text-center text-xs text-stone-400">
                    Item details were not included in the order response.
                  </p>
                )}
              </section>
            </div>

            {/* Right Column: Order Journey */}
            <div className="lg:col-span-7">
              <section className="flex h-full flex-col rounded-xl border border-stone-200/90 bg-white">
                <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
                  <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Order Journey
                  </h3>
                  {timeline.length > 0 && (
                    <span className="text-[11px] font-medium text-emerald-700">
                      {timeline.length} event{timeline.length > 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                <div className="flex-1 p-5">
                  {loading ? (
                    <div className="space-y-5">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex animate-pulse gap-3.5">
                          <div className="h-8 w-8 shrink-0 rounded-full bg-stone-200" />
                          <div className="flex-1 space-y-2 pt-1">
                            <div className="flex justify-between">
                              <div className="h-3.5 w-32 rounded bg-stone-200" />
                              <div className="h-3 w-24 rounded bg-stone-100" />
                            </div>
                            <div className="h-10 w-full rounded-lg bg-stone-100" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200/80 bg-rose-50/50 px-4 py-10 text-center">
                      <FaTriangleExclamation className="mb-2 text-lg text-rose-500" />
                      <p className="text-sm font-medium text-rose-700">
                        {error}
                      </p>
                      <button
                        type="button"
                        onClick={fetchTimeline}
                        className="mt-3 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
                      >
                        Retry
                      </button>
                    </div>
                  ) : timeline.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <FaClockRotateLeft className="mb-2 text-xl text-stone-300" />
                      <p className="text-sm font-medium text-stone-600">
                        No timeline events yet
                      </p>
                      <p className="mt-1 text-xs text-stone-400">
                        Updates will show up here as the order moves forward.
                      </p>
                    </div>
                  ) : (
                    <motion.ol
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-0"
                    >
                      {timeline.map((event, index) => {
                        const config = getStageConfig(event.stage, event.title);
                        const isLast = index === timeline.length - 1;
                        const dateObj = event.timestamp
                          ? new Date(event.timestamp)
                          : null;
                        const isValidDate =
                          dateObj && !Number.isNaN(dateObj.getTime());

                        const dateTimeLabel = isValidDate
                          ? `${dateObj.toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })} · ${dateObj.toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`
                          : "";

                        return (
                          <motion.li
                            key={index}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.06 }}
                            className="relative flex gap-3.5"
                          >
                            {/* Left Rail: Icon + Connector */}
                            <div className="flex flex-col items-center">
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs ring-1 ${config.node}`}
                              >
                                {config.icon}
                              </div>
                              {!isLast && (
                                <div className="my-1 w-px flex-1 bg-stone-200" />
                              )}
                            </div>

                            {/* Right Content */}
                            <div
                              className={`min-w-0 flex-1 ${isLast ? "pb-1" : "pb-6"}`}
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 pt-1">
                                <h4 className="font-sans text-sm font-semibold text-stone-900">
                                  {formatLabel(event.title)}
                                </h4>
                                {dateTimeLabel && (
                                  <time className="text-[11px] font-medium text-stone-400 tabular-nums">
                                    {dateTimeLabel}
                                  </time>
                                )}
                              </div>

                              {event.details && (
                                <p className="mt-1.5 break-words rounded-lg bg-stone-50 px-3 py-2 text-xs leading-relaxed text-stone-600 ring-1 ring-stone-200/60">
                                  {fixCurrencyEncoding(event.details)}
                                </p>
                              )}
                            </div>
                          </motion.li>
                        );
                      })}
                    </motion.ol>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}