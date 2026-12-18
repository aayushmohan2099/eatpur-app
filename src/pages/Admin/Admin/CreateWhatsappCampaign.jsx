import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  getWhatsappTemplates,
  createWhatsappTemplate,
  updateWhatsappTemplate,
  deleteWhatsappTemplate,
} from "../../../api/shop.js";
import AlertToast from "./UniComps/AlertToast";
import {
  FaWhatsapp,
  FaEdit,
  FaTrash,
  FaTimes,
  FaSave,
  FaPlus,
  FaSearch,
  FaImage,
} from "react-icons/fa";

const INITIAL_FORM = {
  template_category: "MARKETING",
  template_language: "en",
  template_name: "",
  template_type: "TEXT",
  template_format: "",
  template_footer: "",
  campaign_name: "",
  paramsText: "",
  buttons: [],
  imageFile: null,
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

const renderBodyPreview = (templateFormat, paramsText) => {
  if (!templateFormat) return "";
  const params = String(paramsText || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return templateFormat.replace(/\{\{(\d+)\}\}/g, (match, num) => {
    const idx = Number(num) - 1;
    return params[idx] !== undefined && params[idx] !== "" ? params[idx] : match;
  });
};

// Count unique {{1}}, {{2}}, ... placeholders in template format
const getPlaceholderCount = (templateFormat = "") => {
  const matches = String(templateFormat).match(/\{\{(\d+)\}\}/g);
  if (!matches) return 0;
  const uniqueIndices = new Set(
    matches.map((m) => Number(m.replace(/\D/g, ""))).filter((n) => n > 0),
  );
  return uniqueIndices.size;
};

// Convert editable button rows to Combirds / Meta API payload format
const buildButtonsPayload = (buttons = []) =>
  buttons.map((btn) => {
    const index = Math.max(0, Number.parseInt(btn.index, 10) || 0);
    const value = String(btn.value || "").trim();

    if (btn.sub_type === "url") {
      return {
        type: "button",
        sub_type: "url",
        index,
        parameters: [{ type: "text", text: value }],
      };
    }

    if (btn.sub_type === "quick_reply") {
      return {
        type: "button",
        sub_type: "quick_reply",
        index,
        parameters: [{ type: "payload", payload: value }],
      };
    }

    return {
      type: "button",
      sub_type: "copy_code",
      index,
      parameters: [{ type: "coupon_code", coupon_code: value }],
    };
  });

// Convert saved API buttons array back to editable form rows
const parseButtonsToForm = (defaultButtons = []) => {
  if (!Array.isArray(defaultButtons)) return [];
  return defaultButtons.map((btn, idx) => {
    const subType = btn?.sub_type || "copy_code";
    const firstParam = Array.isArray(btn?.parameters) ? btn.parameters[0] : {};
    const value =
      firstParam?.coupon_code ??
      firstParam?.text ??
      firstParam?.payload ??
      "";

    return {
      sub_type: subType,
      index: Number.isInteger(btn?.index) ? btn.index : idx,
      value: String(value || ""),
    };
  });
};

const getButtonLabel = (btn) => {
  if (btn.sub_type === "copy_code") {
    return btn.value ? `Copy code: ${btn.value}` : "Copy offer code";
  }
  if (btn.sub_type === "url") {
    return btn.value ? `Open link (${btn.value})` : "Visit website";
  }
  return btn.value || "Quick reply";
};

const formatApiError = (err, fallback) => {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    return Object.entries(data)
      .map(([field, msg]) => {
        const text = Array.isArray(msg) ? msg.join(", ") : String(msg);
        return `${field}: ${text}`;
      })
      .join(" | ");
  }
  return fallback;
};

export default function CreateWhatsappCampaign() {
  const formRef = useRef(null);

  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Edit mode state
  const [editingId, setEditingId] = useState(null);
  const [editingStatus, setEditingStatus] = useState("PENDING");
  const [existingImageUrl, setExistingImageUrl] = useState("");

  // Form state
  const [form, setForm] = useState(INITIAL_FORM);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");

  // Filter state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  // Feedback state
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const res = await getWhatsappTemplates();
      const data = res?.data ?? res;
      const list = Array.isArray(data) ? data : data?.results || [];
      setTemplates(list);
    } catch (err) {
      console.error("Load templates error:", err);
      setToast({
        type: "error",
        message: formatApiError(err, "Failed to load templates."),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    if (!form.imageFile) {
      setImagePreviewUrl("");
      return;
    }
    const objectUrl = URL.createObjectURL(form.imageFile);
    setImagePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [form.imageFile]);

  const resetForm = () => {
    setEditingId(null);
    setEditingStatus("PENDING");
    setExistingImageUrl("");
    setForm(INITIAL_FORM);
    setFormError("");
    setFileInputKey((k) => k + 1);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setForm((prev) => ({ ...prev, imageFile: null }));
      return;
    }

    const fileName = file.name.toLowerCase();
    const isJpgExt = fileName.endsWith(".jpg") || fileName.endsWith(".jpeg");
    const isJpgMime =
      !file.type || file.type === "image/jpeg" || file.type === "image/jpg";

    if (!isJpgExt || !isJpgMime) {
      setFormError("Please upload only .jpg or .jpeg image files.");
      e.target.value = "";
      setForm((prev) => ({ ...prev, imageFile: null }));
      return;
    }

    setFormError("");
    setForm((prev) => ({ ...prev, imageFile: file }));
  };

  const handleAddButton = () => {
    setForm((prev) => ({
      ...prev,
      buttons: [
        ...prev.buttons,
        {
          sub_type: "copy_code",
          index: prev.buttons.length,
          value: "",
        },
      ],
    }));
  };

  const handleUpdateButton = (rowIdx, field, value) => {
    setForm((prev) => ({
      ...prev,
      buttons: prev.buttons.map((btn, idx) =>
        idx === rowIdx ? { ...btn, [field]: value } : btn,
      ),
    }));
  };

  const handleRemoveButton = (rowIdx) => {
    setForm((prev) => ({
      ...prev,
      buttons: prev.buttons.filter((_, idx) => idx !== rowIdx),
    }));
  };

  const handleEditClick = (tpl) => {
    setEditingId(tpl.id);
    setEditingStatus(tpl.status || "PENDING");
    setExistingImageUrl(tpl.image_url || "");
    setFormError("");
    setForm({
      template_category: tpl.template_category || "MARKETING",
      template_language: tpl.template_language || "en",
      template_name: tpl.template_name || "",
      template_type: tpl.template_type || "TEXT",
      template_format: tpl.template_format || "",
      template_footer: tpl.template_footer || "",
      campaign_name: tpl.campaign_name || "",
      paramsText: Array.isArray(tpl.default_template_params)
        ? tpl.default_template_params.join("\n")
        : "",
      buttons: parseButtonsToForm(tpl.default_buttons),
      imageFile: null,
    });
    setFileInputKey((k) => k + 1);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const templateName = form.template_name.trim();
    const templateFormat = form.template_format.trim();
    const templateFooter = form.template_footer.trim();

    if (!templateName) {
      setFormError("Template Name is required.");
      return;
    }
    if (!/^[a-z0-9_]+$/.test(templateName)) {
      setFormError(
        "Template Name can only contain lowercase letters, numbers, and underscores (_). Spaces and special characters are not allowed.",
      );
      return;
    }
    if (!templateFormat) {
      setFormError("Template Format (message content) is required.");
      return;
    }
    if (templateFormat.length > 1024) {
      setFormError("Template Format cannot exceed 1024 characters.");
      return;
    }
    if (templateFooter.length > 60) {
      setFormError("Template Footer cannot exceed 60 characters.");
      return;
    }
    if (form.template_type === "IMAGE" && !form.imageFile && !existingImageUrl) {
      setFormError(
        "A JPG/JPEG image upload is required when Template Type is IMAGE.",
      );
      return;
    }

    const emptyButtonRow = form.buttons.find(
      (btn) => !String(btn.value || "").trim(),
    );
    if (emptyButtonRow) {
      setFormError(
        "Please fill in the value for every added button or remove empty button rows.",
      );
      return;
    }

    const paramsArray = form.paramsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const buttonsPayload = buildButtonsPayload(form.buttons);

    const formData = new FormData();
    formData.append("template_category", form.template_category);
    formData.append("template_language", form.template_language);
    formData.append("template_name", templateName);
    formData.append("template_type", form.template_type);
    formData.append("template_format", templateFormat);
    formData.append("template_footer", templateFooter);
    formData.append("campaign_name", form.campaign_name.trim());
    formData.append("default_template_params", JSON.stringify(paramsArray));
    formData.append("default_buttons", JSON.stringify(buttonsPayload));
    formData.append("is_active", "true");

    // Append image only when a new file is selected
    if (form.imageFile) {
      formData.append("image", form.imageFile);
    }

    setSubmitting(true);
    setFormError("");
    setToast(null);

    try {
      if (editingId) {
        const res = await updateWhatsappTemplate(editingId, formData);
        const updated = res?.data ?? res;
        setTemplates((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item)),
        );
        setToast({
          type: "success",
          message: `Template "${updated.template_name}" updated successfully.`,
        });
      } else {
        const res = await createWhatsappTemplate(formData);
        const created = res?.data ?? res;
        setTemplates((prev) => [created, ...prev]);
        setToast({
          type: "success",
          message: `Template "${created.template_name}" saved with PENDING status.`,
        });
      }
      resetForm();
    } catch (err) {
      console.error("Save template error:", err);
      setFormError(formatApiError(err, "Failed to save template."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tpl) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the template "${tpl.template_name}"?`,
    );
    if (!confirmed) return;

    setDeletingId(tpl.id);
    setToast(null);
    try {
      await deleteWhatsappTemplate(tpl.id);
      setTemplates((prev) => prev.filter((item) => item.id !== tpl.id));
      if (editingId === tpl.id) {
        resetForm();
      }
      setToast({
        type: "success",
        message: `Template "${tpl.template_name}" deleted successfully.`,
      });
    } catch (err) {
      console.error("Delete template error:", err);
      setToast({
        type: "error",
        message: formatApiError(err, "Failed to delete template."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const filteredTemplates = useMemo(() => {
    const query = search.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (statusFilter && tpl.status !== statusFilter) return false;
      if (categoryFilter && tpl.template_category !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        String(tpl.template_name || "").toLowerCase().includes(query) ||
        String(tpl.campaign_name || "").toLowerCase().includes(query) ||
        String(tpl.template_format || "").toLowerCase().includes(query)
      );
    });
  }, [templates, search, statusFilter, categoryFilter]);

  const activePreviewImage = imagePreviewUrl || existingImageUrl;
  const renderedPreview = renderBodyPreview(
    form.template_format,
    form.paramsText,
  );
  const detectedPlaceholderCount = getPlaceholderCount(form.template_format);
  const enteredParamsCount = form.paramsText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean).length;

  return (
    <div className="space-y-7 pb-6">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 px-5 py-5 text-white shadow-xl shadow-emerald-950/10 sm:px-7 sm:py-6">
        <div className="pointer-events-none absolute -right-12 -top-20 -z-10 h-56 w-56 rounded-full border-[30px] border-white/[0.06]" />
        <div className="pointer-events-none absolute bottom-[-6rem] right-32 -z-10 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-100">
                <FaWhatsapp className="text-xs" />
                Campaign studio
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                WhatsApp templates
              </h2>
            </div>
            <p className="max-w-xl text-xs leading-5 text-emerald-100/80 sm:text-sm">
              Shape clear, on-brand messages and preview how they’ll look before
              sending them for approval.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-medium text-white/90">
              <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.8)]" />
              New templates start as Pending
            </span>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-emerald-950 shadow-sm transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-white/70"
              >
                <FaPlus className="text-[10px]" /> New template
              </button>
            )}
          </div>
        </div>
      </header>

      {toast && <AlertToast type={toast.type} message={toast.message} />}

      {/* Create / Edit Form and Live Preview */}
      <div
        ref={formRef}
        className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.8fr)]"
      >
        <form
          onSubmit={handleSubmit}
          className="min-w-0 space-y-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_18px_50px_-36px_rgba(15,23,42,0.35)] sm:p-7"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                Template builder
              </p>
              <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                {editingId ? "Edit your template" : "Create a template"}
              </h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Required fields are marked with an asterisk.
              </p>
            </div>
            <span
              className={`mt-1 shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${getStatusBadgeClasses(
                editingId ? editingStatus : "PENDING",
              )}`}
            >
              {editingId ? editingStatus : "PENDING"}
            </span>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          {/* Category and Language */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Template Category *
              </label>
              <select
                value={form.template_category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, template_category: e.target.value }))
                }
                disabled={submitting}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-slate-800 shadow-sm transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="MARKETING">MARKETING</option>
                <option value="UTILITY">UTILITY</option>
                <option value="AUTHENTICATION">AUTHENTICATION</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Template Language *
              </label>
              <select
                value={form.template_language}
                onChange={(e) =>
                  setForm((p) => ({ ...p, template_language: e.target.value }))
                }
                disabled={submitting}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-slate-800 shadow-sm transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="en">English (en)</option>
                <option value="en_US">English US (en_US)</option>
                <option value="en_GB">English UK (en_GB)</option>
                <option value="hi">Hindi (hi)</option>
              </select>
            </div>
          </div>

          {/* Template Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Template Name *
            </label>
            <input
              type="text"
              value={form.template_name}
              onChange={(e) =>
                setForm((p) => ({ ...p, template_name: e.target.value }))
              }
              disabled={submitting}
              placeholder="e.g. app_verification_code"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 font-mono text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Lowercase alphanumeric characters and underscores (_) only. Spaces
              and special characters are not allowed.
            </p>
          </div>

          {/* Template Type and Combirds API Campaign Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Template Type *
              </label>
              <select
                value={form.template_type}
                onChange={(e) =>
                  setForm((p) => ({ ...p, template_type: e.target.value }))
                }
                disabled={submitting}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-slate-800 shadow-sm transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="TEXT">TEXT</option>
                <option value="IMAGE">IMAGE</option>
                <option value="VIDEO">VIDEO</option>
                <option value="DOCUMENT">DOCUMENT</option>
                <option value="LOCATION">LOCATION</option>
                <option value="CONTACT">CAROUESEL</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Eatpur Campaign Name 
              </label>
              <input
                type="text"
                value={form.campaign_name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, campaign_name: e.target.value }))
                }
                disabled={submitting}
                placeholder="e.g. Eatpur_Natural_Offers"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Exact Live API Campaign name from the Combirds dashboard used
                when sending directly.
              </p>
            </div>
          </div>

          {/* Template Format */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Template Format *
              </label>
              <span className="text-[11px] text-slate-500">
                {form.template_format.length}/1024
              </span>
            </div>
            <textarea
              rows={5}
              maxLength={1024}
              value={form.template_format}
              onChange={(e) =>
                setForm((p) => ({ ...p, template_format: e.target.value }))
              }
              disabled={submitting}
              placeholder="Hello {{1}}, your code will expire in {{2}} mins."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Text formatting: <code>*bold*</code>, <code>_italic_</code>,{" "}
              <code>~strikethrough~</code>. Use <code>{"{{1}}"}</code>,{" "}
              <code>{"{{2}}"}</code> for variables.
            </p>
          </div>

          {/* Template Footer */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Template Footer (Optional)
              </label>
              <span className="text-[11px] text-slate-500">
                {form.template_footer.length}/60
              </span>
            </div>
            <input
              type="text"
              maxLength={60}
              value={form.template_footer}
              onChange={(e) =>
                setForm((p) => ({ ...p, template_footer: e.target.value }))
              }
              disabled={submitting}
              placeholder="Enter footer text here"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          {/* JPG Image Upload Only */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Upload Image (JPG/JPEG only)
              {form.template_type === "IMAGE" ? " *" : " (optional)"}
            </label>
            <input
              key={fileInputKey}
              type="file"
              accept=".jpg,.jpeg,image/jpeg"
              onChange={handleImageChange}
              disabled={submitting}
              className="block w-full cursor-pointer rounded-xl border border-dashed border-emerald-900/20 bg-emerald-50/40 p-3 text-xs text-slate-600 transition hover:bg-emerald-50 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-emerald-800 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-900"
            />
            {editingId && existingImageUrl && !form.imageFile && (
              <p className="mt-1 text-[11px] text-slate-500">
                An existing image is already saved. It will only be replaced if
                you select a new .jpg/.jpeg file.
              </p>
            )}
          </div>

          {/* Default Template Params */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Simple Values (One per line)
              </label>
              <span className="text-[11px] text-slate-500">
                {enteredParamsCount} entered
                {detectedPlaceholderCount > 0
                  ? ` / ${detectedPlaceholderCount} detected`
                  : ""}
              </span>
            </div>
            <textarea
              rows={4}
              value={form.paramsText}
              onChange={(e) =>
                setForm((p) => ({ ...p, paramsText: e.target.value }))
              }
              disabled={submitting}
              placeholder={"{name}\n20\nEATPUR20\n31st Jan\nhttps://eatpur.in"}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-3 font-mono text-sm text-slate-800 shadow-sm transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Dynamic placeholders <code>{"{name}"}</code>,{" "}
              <code>{"{order_id}"}</code>, and <code>{"{amount}"}</code> are
              replaced automatically per customer when sending. Leave blank for
              templates without variables.
            </p>
          </div>

          {/* Dynamic Template Buttons */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Template Buttons (Optional)
                </label>
                <p className="text-[11px] text-slate-500">
                  Add dynamic buttons required by your Meta/Combirds template
                  (e.g., Copy Code, Dynamic URL, or Quick Reply).
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleAddButton}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-40"
              >
                <FaPlus className="text-[10px]" /> Add Button
              </button>
            </div>

            {form.buttons.length > 0 && (
              <div className="space-y-2.5">
                {form.buttons.map((btn, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-[1.1fr_0.45fr_1.45fr_auto] sm:items-end"
                  >
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Button Type
                      </label>
                      <select
                        value={btn.sub_type}
                        onChange={(e) =>
                          handleUpdateButton(rowIdx, "sub_type", e.target.value)
                        }
                        disabled={submitting}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                      >
                        <option value="copy_code">Copy Code (copy_code)</option>
                        <option value="url">Dynamic URL (url)</option>
                        <option value="quick_reply">
                          Quick Reply (quick_reply)
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        Index
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={9}
                        value={btn.index}
                        onChange={(e) =>
                          handleUpdateButton(rowIdx, "index", e.target.value)
                        }
                        disabled={submitting}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                        {btn.sub_type === "copy_code"
                          ? "Coupon Code *"
                          : btn.sub_type === "url"
                            ? "Dynamic URL Suffix *"
                            : "Reply Payload *"}
                      </label>
                      <input
                        type="text"
                        value={btn.value}
                        onChange={(e) =>
                          handleUpdateButton(rowIdx, "value", e.target.value)
                        }
                        disabled={submitting}
                        placeholder={
                          btn.sub_type === "copy_code"
                            ? "e.g. EATPUR20"
                            : btn.sub_type === "url"
                              ? "e.g. {order_id}"
                              : "e.g. CONFIRM_ORDER"
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleRemoveButton(rowIdx)}
                      title="Remove button"
                      className="inline-flex h-[34px] items-center justify-center rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs text-red-700 transition hover:bg-red-100 disabled:opacity-40"
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
            {editingId && (
              <button
                type="button"
                disabled={submitting}
                onClick={resetForm}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40"
              >
                <FaTimes className="text-xs" /> Cancel Edit
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:from-emerald-900 hover:to-emerald-800 focus:outline-none focus:ring-4 focus:ring-emerald-700/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FaSave className="text-xs" />
              {submitting
                ? editingId
                  ? "Updating..."
                  : "Saving..."
                : editingId
                  ? "Update Template"
                  : "Save Template"}
            </button>
          </div>
        </form>

        {/* Live Preview Card */}
        <aside className="min-w-0 rounded-2xl border border-emerald-950/10 bg-gradient-to-br from-emerald-50 via-[#f2f7ef] to-[#e6f1e8] p-4 shadow-sm sm:p-5 xl:sticky xl:top-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-800/65">
                Your message
              </p>
              <h3 className="mt-1 text-base font-semibold text-emerald-950">
                Live preview
              </h3>
            </div>
            <span className="rounded-full border border-emerald-900/10 bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
              Instant
            </span>
          </div>
          <div className="rounded-2xl border border-white/80 bg-[#e7e5dc] p-3 shadow-inner sm:p-4">
            <div className="mx-auto max-w-[340px] overflow-hidden rounded-[1.65rem] border-[5px] border-slate-900 bg-[#f7f5ef] shadow-xl">
              <div className="flex items-center gap-2 bg-emerald-800 px-3 py-3 text-white">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                  <FaWhatsapp className="text-base" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">
                    EatPur Naturals
                  </p>
                  <p className="text-[9px] text-emerald-100/80">
                    Business account
                  </p>
                </div>
              </div>
              <div className="min-h-40 bg-[radial-gradient(circle_at_1px_1px,rgba(16,87,62,0.08)_1px,transparent_0)] bg-[length:14px_14px] p-3">
                <div className="mb-1 text-center text-[9px] font-medium text-slate-400">
                  TODAY
                </div>
                <div className="ml-auto max-w-[94%] rounded-2xl rounded-tr-sm bg-[#dcf8c6] p-3 shadow-sm">
                  {activePreviewImage ? (
                    <img
                      src={activePreviewImage}
                      alt="Template header preview"
                      className="mb-2 h-32 w-full rounded-lg object-cover"
                    />
                  ) : form.template_type === "IMAGE" ? (
                    <div className="mb-2 flex h-28 flex-col items-center justify-center rounded-lg border border-dashed border-amber-300 bg-amber-50 text-amber-700">
                      <FaImage className="mb-1 text-xl opacity-70" />
                      <span className="text-[10px]">Image header preview</span>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <p className="min-h-12 whitespace-pre-line break-words text-xs leading-relaxed text-slate-800">
                      {renderedPreview || "Message preview will appear here..."}
                    </p>
                    {form.template_footer && (
                      <p className="border-t border-emerald-900/10 pt-1 text-[10px] text-slate-500">
                        {form.template_footer}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-1 text-[9px] text-slate-500">
                      10:42 <span className="font-bold text-sky-600">✓✓</span>
                    </div>
                    {form.buttons.length > 0 && (
                      <div className="space-y-1 border-t border-emerald-900/10 pt-2">
                        {form.buttons.map((btn, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-white/80 px-2.5 py-1.5 text-center text-[11px] font-semibold text-emerald-800"
                          >
                            {getButtonLabel(btn)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-center text-[9px] text-slate-400">
                  Preview updates as you type
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-lg border border-white/80 bg-white/70 px-2.5 py-1.5 text-[10px] font-bold text-emerald-900">
              {form.template_category}
            </span>
            <span className="rounded-lg border border-white/80 bg-white/70 px-2.5 py-1.5 text-[10px] text-slate-600">
              {form.template_language}
            </span>
            <span className="rounded-lg border border-white/80 bg-white/70 px-2.5 py-1.5 text-[10px] text-slate-600">
              {form.template_type}
            </span>
          </div>
        </aside>
      </div>

      {/* Saved Templates List */}
      <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_18px_50px_-36px_rgba(15,23,42,0.35)] sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
              Your library
            </p>
            <h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
              Saved templates{" "}
              <span className="text-slate-400">({filteredTemplates.length})</span>
            </h3>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative">
              <FaSearch className="text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search template or campaign..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-8 pr-3 text-sm transition focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-700/10 sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-700/10"
            >
              <option value="">All Status</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-700/10"
            >
              <option value="">All Categories</option>
              <option value="MARKETING">MARKETING</option>
              <option value="UTILITY">UTILITY</option>
              <option value="AUTHENTICATION">AUTHENTICATION</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="animate-pulse grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            No saved templates found. Use the form above to create a new
            template.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((tpl) => {
              const isBeingEdited = editingId === tpl.id;
              const paramCount = Array.isArray(tpl.default_template_params)
                ? tpl.default_template_params.length
                : 0;
              const buttonCount = Array.isArray(tpl.default_buttons)
                ? tpl.default_buttons.length
                : 0;

              return (
                <div
                  key={tpl.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                    isBeingEdited
                      ? "border-emerald-700 bg-emerald-50/30 shadow-md ring-1 ring-emerald-700"
                      : "border-slate-200 bg-white shadow-sm hover:border-emerald-200"
                  }`}
                >
                  {tpl.image_url && (
                    <img
                      src={tpl.image_url}
                      alt={tpl.template_name}
                      className="h-36 w-full border-b border-slate-100 object-cover"
                    />
                  )}

                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold font-mono text-slate-900 truncate">
                          {tpl.template_name}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {tpl.campaign_name
                            ? `Campaign: ${tpl.campaign_name}`
                            : "Campaign: Not set yet"}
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

                    <p className="text-xs text-slate-600 line-clamp-3 whitespace-pre-line flex-1">
                      {tpl.template_format}
                    </p>

                    {tpl.template_footer && (
                      <p className="text-[10px] text-slate-400 truncate">
                        Footer: {tpl.template_footer}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {tpl.template_category}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {tpl.template_language}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {tpl.template_type}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {paramCount} params
                      </span>
                      {buttonCount > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                          {buttonCount} button{buttonCount === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-3 mt-1 border-t border-slate-100">
                      <button
                        type="button"
                        disabled={submitting || deletingId === tpl.id}
                        onClick={() => handleEditClick(tpl)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <FaEdit className="text-[11px]" /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={submitting || deletingId === tpl.id}
                        onClick={() => handleDelete(tpl)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                      >
                        <FaTrash className="text-[11px]" />
                        {deletingId === tpl.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}