// GstR1Template.jsx
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { fetchGSTR1Data, downloadGSTR1Report } from "../../../api/logistics";
import {
  Calculator,
  Download,
  FileText,
  Search,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

const PAGE_SIZE = 15;

const getProductLabel = (productName = "") => {
  const name = String(productName).trim();
  const fiveInOneIndex = name.search(/\(\s*5\s+in\s+one\s*\)/i);

  if (fiveInOneIndex !== -1) {
    const closingParenIndex = name.indexOf(")", fiveInOneIndex);
    return closingParenIndex === -1
      ? name.slice(0, fiveInOneIndex).trim()
      : name.slice(0, closingParenIndex + 1).trim();
  }

  return name.length > 72 ? `${name.slice(0, 69).trimEnd()}...` : name;
};

const GstR1Template = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async (sDate = "", eDate = "") => {
    setError("");
    if (sDate && eDate && sDate > eDate) {
      setError("Start date cannot be after end date.");
      return;
    }

    try {
      setLoading(true);
      const data = await fetchGSTR1Data(sDate, eDate);
      setRows(Array.isArray(data?.results) ? data.results : []);
      setCurrentPage(1);
    } catch (err) {
      console.error("Failed to fetch GSTR-1 data:", err);
      setError("Failed to load GSTR-1 data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData("", "");
  }, [loadData]);

  const handleDownload = async () => {
    setError("");
    try {
      setDownloading(true);
      await downloadGSTR1Report(startDate, endDate);
    } catch (err) {
      console.error("GSTR-1 download failed:", err);
      setError("Excel report cannot be downloaded.");
    } finally {
      setDownloading(false);
    }
  };

  const handleReset = () => {
    setStartDate("");
    setEndDate("");
    setSearchTerm("");
    setCurrentPage(1);
    loadData("", "");
  };

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        String(r.customer_name || "").toLowerCase().includes(q) ||
        String(r.product_name || "").toLowerCase().includes(q) ||
        String(r.invoice_number || "").toLowerCase().includes(q) ||
        String(r.order_number || "").toLowerCase().includes(q) ||
        String(r.customer_phone || "").toLowerCase().includes(q)
    );
  }, [rows, searchTerm]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, r) => {
        acc.taxable += Number(r.taxable_amount || 0);
        acc.tax += Number(r.tax_value || 0);
        acc.total += Number(r.total_amount || 0);
        return acc;
      },
      { taxable: 0, tax: 0, total: 0 }
    );
  }, [filteredRows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const pageRows = filteredRows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );
  const firstVisibleRow = filteredRows.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0;
  const lastVisibleRow = Math.min(currentPage * PAGE_SIZE, filteredRows.length);

  return (
    <>
      <style>{`
        .gstr-report {
          box-sizing: border-box;
          width: 100%;
          max-width: 1760px;
          margin: 0 auto;
          padding: clamp(16px, 2vw, 28px);
          color: #203728;
        }
        .gstr-report *,
        .gstr-report *::before,
        .gstr-report *::after { box-sizing: border-box; }
        .gstr-report__header,
        .gstr-report__toolbar,
        .gstr-report__filters,
        .gstr-report__pagination,
        .gstr-report__page-controls { display: flex; align-items: center; }
        .gstr-report__header {
          position: relative;
          justify-content: space-between;
          gap: 20px;
          min-height: 122px;
          margin-bottom: 10px;
          padding: 20px 24px;
          overflow: hidden;
          border: 1px solid #cce4ce;
          border-radius: 20px;
          background:
            radial-gradient(ellipse at 75% 125%, rgba(85,170,104,.24) 0 25%, transparent 25.4%),
            radial-gradient(ellipse at 95% 150%, rgba(103,185,119,.20) 0 35%, transparent 35.4%),
            linear-gradient(110deg, #e0f1e2 0%, #f0f8ef 55%, #d2e9d4 100%);
          box-shadow: 0 10px 24px rgba(54,116,60,.11);
        }
        .gstr-report__hero {
          z-index: 1;
          display: flex;
          align-items: center;
          gap: 20px;
          min-width: 0;
        }
        .gstr-report__hero-icon {
          display: grid;
          flex: 0 0 76px;
          width: 76px;
          height: 76px;
          place-items: center;
          border-radius: 15px;
          background: linear-gradient(145deg, #65a944, #347a37);
          color: #fff;
          box-shadow: 0 8px 18px rgba(54,119,51,.24);
        }
        .gstr-report__hero-copy {
          padding-left: 20px;
          border-left: 2px solid rgba(73,132,73,.48);
        }
        .gstr-report__eyebrow {
          margin: 0 0 2px;
          color: #4e7251;
          font-size: 15px;
          font-weight: 750;
          letter-spacing: -.01em;
        }
        .gstr-report__title {
          margin: 0;
          color: #1d3824;
          font-family: "Satoshi", Inter, ui-sans-serif, system-ui, sans-serif;
          font-size: clamp(25px, 2.5vw, 34px);
          font-weight: 750;
          letter-spacing: -.04em;
        }
        .gstr-report__subtitle { margin: 4px 0 0; color: #526d55; font-size: 14px; font-weight: 550; }
        .gstr-report__download,
        .gstr-report__apply,
        .gstr-report__reset,
        .gstr-report__page-controls button {
          min-height: 40px;
          border-radius: 9px;
          font: inherit;
          font-size: 13px;
          font-weight: 650;
          transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;
        }
        .gstr-report__download,
        .gstr-report__apply {
          border: 1px solid #3c8138;
          background: linear-gradient(135deg, #66a944, #347d38);
          color: #fff;
          cursor: pointer;
        }
        .gstr-report__download {
          z-index: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 48px;
          padding: 0 20px;
          border-radius: 12px;
          white-space: nowrap;
          box-shadow: 0 7px 16px rgba(56,119,47,.23);
        }
        .gstr-report__download:hover:not(:disabled),
        .gstr-report__apply:hover:not(:disabled) {
          border-color: #28652e;
          background: linear-gradient(135deg, #55963b, #28652e);
          transform: translateY(-1px);
        }
        .gstr-report__download:disabled,
        .gstr-report__apply:disabled,
        .gstr-report__reset:disabled { cursor: not-allowed; opacity: .55; }
        .gstr-report__toolbar {
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 12px;
          padding: 12px 14px;
          border: 1px solid #e0eade;
          border-radius: 16px;
          background: rgba(255,255,255,.88);
          box-shadow: 0 5px 16px rgba(50,91,49,.07);
        }
        .gstr-report__filters { flex: 1; flex-wrap: wrap; gap: 9px; min-width: 0; }
        .gstr-report__search {
          position: relative;
          flex: 1 1 250px;
          min-width: 190px;
        }
        .gstr-report__search-icon {
          position: absolute;
          top: 50%;
          left: 12px;
          color: #668068;
          pointer-events: none;
          transform: translateY(-50%);
        }
        .gstr-report__search input,
        .gstr-report__date input {
          width: 100%;
          height: 40px;
          border: 1px solid #dce7dc;
          border-radius: 11px;
          background: #fff;
          color: #2b422f;
          font: inherit;
          font-size: 13px;
          outline: none;
        }
        .gstr-report__search input { padding: 0 12px 0 40px; }
        .gstr-report__search input::placeholder { color: #778a77; }
        .gstr-report__date {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #48644b;
          font-size: 12px;
          font-weight: 650;
          white-space: nowrap;
        }
        .gstr-report__date input { width: 145px; padding: 0 8px; }
        .gstr-report__search input:focus,
        .gstr-report__date input:focus {
          border-color: #86b782;
          box-shadow: 0 0 0 3px rgba(69,139,62,.13);
        }
        .gstr-report__apply,
        .gstr-report__reset { padding: 0 16px; }
        .gstr-report__reset {
          border: 1px solid #bfd4bd;
          background: #fff;
          color: #426444;
          cursor: pointer;
        }
        .gstr-report__reset:hover:not(:disabled) { border-color: #86b782; background: #f3f8f1; }
        .gstr-report__result-count {
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 13px;
          padding-left: 17px;
          border-left: 1px solid #dfe9dc;
          color: #5b705b;
          font-size: 11px;
          font-weight: 700;
          text-align: center;
          text-transform: uppercase;
        }
        .gstr-report__result-count > div { display: flex; flex-direction: column; gap: 2px; }
        .gstr-report__result-count strong {
          color: #397c35;
          font-size: 28px;
          font-weight: 800;
          line-height: 1;
          letter-spacing: -.04em;
        }
        .gstr-report__cart-icon {
          display: grid;
          width: 44px;
          height: 44px;
          place-items: center;
          border-radius: 50%;
          background: #e5f1e2;
          color: #478b3b;
        }
        .gstr-report__error { margin: -4px 0 14px; color: #b42318; font-size: 13px; }
        .gstr-report__summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 13px;
          margin-bottom: 17px;
        }
        .gstr-report__summary-card {
          position: relative;
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 18px;
          min-width: 0;
          min-height: 96px;
          padding: 14px 20px;
          overflow: hidden;
          border: 1px solid;
          border-radius: 17px;
          box-shadow: 0 6px 18px rgba(50,91,49,.08);
        }
        .gstr-report__summary-card::after {
          position: absolute;
          right: -9%;
          bottom: -82%;
          width: 72%;
          height: 150%;
          border-radius: 50%;
          content: "";
          opacity: .46;
          pointer-events: none;
        }
        .gstr-report__summary-card--taxable {
          border-color: #9cebd0;
          background: linear-gradient(110deg, #f1fff9 0%, #e8fff5 65%, #d2faec 100%);
        }
        .gstr-report__summary-card--taxable::after { background: #a5f1d7; }
        .gstr-report__summary-card--tax {
          border-color: #cce2c4;
          background: linear-gradient(110deg, #f6fbf2 0%, #eef7e9 65%, #e0efd8 100%);
        }
        .gstr-report__summary-card--tax::after { background: #c5e1b8; }
        .gstr-report__summary-card--total {
          border-color: #ffd2a8;
          background: linear-gradient(110deg, #fff9f2 0%, #fff4e8 65%, #ffead2 100%);
        }
        .gstr-report__summary-card--total::after { background: #ffd19f; }
        .gstr-report__summary-icon {
          z-index: 1;
          display: grid;
          flex: 0 0 60px;
          width: 60px;
          height: 60px;
          place-items: center;
          border-radius: 50%;
        }
        .gstr-report__summary-card--taxable .gstr-report__summary-icon {
          background: #b7f4df;
          color: #0eaa75;
        }
        .gstr-report__summary-card--tax .gstr-report__summary-icon {
          background: #d9ebce;
          color: #56853b;
        }
        .gstr-report__summary-card--total .gstr-report__summary-icon {
          background: #ffe0bd;
          color: #e8761f;
        }
        .gstr-report__summary-copy {
          z-index: 1;
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 5px;
        }
        .gstr-report__summary-label { color: #4b624d; font-size: 13px; font-weight: 700; }
        .gstr-report__summary-value {
          color: #243d29;
          font-size: clamp(20px, 2vw, 27px);
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          letter-spacing: -.035em;
        }
        .gstr-report__table-card {
          overflow: hidden;
          border: 1px solid #d5e5d1;
          border-radius: 18px;
          background: #fff;
          box-shadow: 0 8px 22px rgba(50,91,49,.10);
        }
        .gstr-report__table-scroll { overflow-x: auto; }
        .gstr-report__table {
          width: 100%;
          table-layout: fixed;
          border-collapse: collapse;
          font-size: 12px;
        }
        .gstr-report__table thead { background: #347d38; }
        .gstr-report__table th {
          padding: 15px 10px;
          border-bottom: 1px solid #28662e;
          color: #fff;
          background: linear-gradient(110deg, #589b3d, #34783a);
          font-size: 10px;
          font-weight: 750;
          letter-spacing: .06em;
          text-align: left;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .gstr-report__table td {
          overflow: hidden;
          padding: 11px 10px;
          border-bottom: 1px solid #eaf0e8;
          color: #263d2b;
          line-height: 1.4;
          text-overflow: ellipsis;
          vertical-align: middle;
        }
        .gstr-report__table tbody tr:nth-child(even) { background: #f5f9f2; }
        .gstr-report__table tbody tr:last-child td { border-bottom: 0; }
        .gstr-report__table tbody tr:hover { background: #edf6e9; }
        .gstr-report__table thead th:first-child,
        .gstr-report__table tbody td:first-child {
          font-weight: 700;
          text-align: center;
        }
        .gstr-report__table thead th:first-child { color: #fff; }
        .gstr-report__table tbody td:first-child { color: #397c35; }
        .gstr-report__primary-cell,
        .gstr-report__secondary-cell {
          display: block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .gstr-report__primary-cell { color: #263d2b; font-weight: 700; }
        .gstr-report__secondary-cell {
          margin-top: 3px;
          color: #536b54;
          font-size: 12px;
          font-weight: 550;
        }
        .gstr-report__tax-split {
          overflow-wrap: anywhere;
          white-space: normal;
        }
        .gstr-report__product { color: #263d2b !important; font-weight: 650; }
        .gstr-report__state,
        .gstr-report__taxable { color: #263d2b !important; font-weight: 700; }
        .gstr-report__serial,
        .gstr-report__state-badge,
        .gstr-report__total-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 32px;
          padding: 0 10px;
          border-radius: 9px;
          background: #e4f0df;
          color: #397a34 !important;
          font-weight: 800;
        }
        .gstr-report__serial { min-width: 32px; }
        .gstr-report__state-badge {
          min-height: 29px;
          padding: 0 8px;
          border-radius: 999px;
          background: #e0efda;
          color: #377b35 !important;
          white-space: nowrap;
        }
        .gstr-report__total { font-size: 13px; white-space: nowrap; }
        .gstr-report__numeric {
          text-align: right !important;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .gstr-report__total { color: #304c32 !important; font-weight: 700; }
        .gstr-report__empty { height: 110px; color: #829082 !important; text-align: center; }
        .gstr-report__pagination {
          justify-content: space-between;
          gap: 12px;
          min-height: 60px;
          padding: 10px 16px;
          border-top: 1px solid #edf0ea;
          color: #899389;
          font-size: 12px;
        }
        .gstr-report__pagination strong { color: #455747; }
        .gstr-report__page-controls { gap: 12px; }
        .gstr-report__page-controls button {
          min-height: 34px;
          padding: 0 12px;
          border: 1px solid #e0e7dc;
          background: #fff;
          color: #536653;
          cursor: pointer;
        }
        .gstr-report__page-controls button:hover:not(:disabled) {
          border-color: #b8c8b3;
          background: #f7f9f5;
        }
        .gstr-report__page-controls button:disabled { color: #b1b9b0; cursor: not-allowed; }
        .gstr-report__sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0,0,0,0);
          white-space: nowrap;
          clip-path: inset(50%);
        }
        @media (max-width: 920px) {
          .gstr-report__toolbar { align-items: flex-start; }
          .gstr-report__filters { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); }
          .gstr-report__search { grid-column: 1 / -1; }
          .gstr-report__date input { flex: 1; width: auto; min-width: 0; }
          .gstr-report__date { min-width: 0; }
          .gstr-report__table { min-width: 900px; }
        }
        @media (max-width: 600px) {
          .gstr-report { padding: 16px 12px; }
          .gstr-report__header { align-items: flex-start; flex-direction: column; margin-bottom: 16px; }
          .gstr-report__download { width: 100%; }
          .gstr-report__toolbar { flex-direction: column; padding: 11px; }
          .gstr-report__filters { width: 100%; }
          .gstr-report__apply, .gstr-report__reset { flex: 1; }
          .gstr-report__result-count {
            flex-direction: row;
            align-items: baseline;
            gap: 7px;
            padding: 0;
            border: 0;
          }
          .gstr-report__summary { grid-template-columns: 1fr; gap: 9px; }
          .gstr-report__summary-card { padding: 13px 15px; }
          .gstr-report__pagination { align-items: flex-start; flex-direction: column; padding: 13px; }
          .gstr-report__page-controls { width: 100%; justify-content: space-between; }
          .gstr-report__table { min-width: 0; }
          .gstr-report__table colgroup { display: none; }
          .gstr-report__table thead { display: none; }
          .gstr-report__table,
          .gstr-report__table tbody { display: block; }
          .gstr-report__table tbody { padding: 10px; }
          .gstr-report__table tbody tr {
            display: block;
            margin-bottom: 11px;
            padding: 6px 12px;
            border: 1px solid #e8ede5;
            border-radius: 12px;
            background: #fff;
            box-shadow: 0 3px 10px rgba(37,54,38,.04);
          }
          .gstr-report__table tbody tr:last-child { margin-bottom: 0; }
          .gstr-report__table tbody td {
            display: flex;
            width: 100%;
            min-height: 37px;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 8px 0;
            border-bottom: 1px solid #f0f2ed;
            text-align: right;
            white-space: normal;
          }
          .gstr-report__table tbody td::before {
            flex: 0 0 88px;
            color: #344b37;
            content: attr(data-label);
            font-size: 10px;
            font-weight: 750;
            letter-spacing: .04em;
            text-align: left;
            text-transform: uppercase;
          }
          .gstr-report__table tbody td:last-child { border-bottom: 0; }
          .gstr-report__cell-content { flex: 1; min-width: 0; text-align: right; }
          .gstr-report__cell-content .gstr-report__primary-cell,
          .gstr-report__cell-content .gstr-report__secondary-cell { max-width: 100%; }
          .gstr-report__table tbody .gstr-report__product { overflow-wrap: anywhere; }
          .gstr-report__table tbody .gstr-report__numeric { text-align: right !important; }
          .gstr-report__table tbody .gstr-report__empty {
            display: block;
            height: auto;
            padding: 22px 10px;
            border: 0;
            text-align: center;
          }
          .gstr-report__table tbody .gstr-report__empty::before { content: none; }
        }
      `}</style>
      <section className="gstr-report">
      <header className="gstr-report__header">
        <div className="gstr-report__hero">
          <div className="gstr-report__hero-icon" aria-hidden="true">
            <FileText size={34} strokeWidth={2.2} />
          </div>
          <div className="gstr-report__hero-copy">
            <p className="gstr-report__eyebrow">Sales &amp; Tax Summary</p>
            <h2 className="gstr-report__title">GSTR-1 Sales Report</h2>
            <p className="gstr-report__subtitle">
              Review paid orders and download the report for your records.
            </p>
          </div>
        </div>
        <button
          className="gstr-report__download"
          onClick={handleDownload}
          disabled={downloading || filteredRows.length === 0}
        >
          <Download size={18} strokeWidth={2.4} />
          {downloading ? "Downloading..." : "Download Excel (.xlsx)"}
        </button>
      </header>

      <div className="gstr-report__toolbar">
        <div className="gstr-report__filters">
          <label className="gstr-report__search">
            <span className="gstr-report__sr-only">Search sales</span>
            <Search className="gstr-report__search-icon" size={19} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search customer, product, invoice, phone..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </label>
          <label className="gstr-report__date">
            <span>From</span>
            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
          <label className="gstr-report__date">
            <span>To</span>
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
          <button
            className="gstr-report__apply"
            onClick={() => loadData(startDate, endDate)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Apply"}
          </button>
          <button
            className="gstr-report__reset"
            onClick={handleReset}
            disabled={loading}
          >
            Reset
          </button>
        </div>
        <div className="gstr-report__result-count">
          <div>
            <strong>{filteredRows.length}</strong>
            <span>Paid orders</span>
          </div>
          <span className="gstr-report__cart-icon" aria-hidden="true">
            <ShoppingCart size={21} />
          </span>
        </div>
      </div>

      {error && <p className="gstr-report__error" role="alert">{error}</p>}

      <div className="gstr-report__summary">
        <article className="gstr-report__summary-card gstr-report__summary-card--taxable">
          <span className="gstr-report__summary-icon" aria-hidden="true">
            <TrendingUp size={23} />
          </span>
          <span className="gstr-report__summary-copy">
            <span className="gstr-report__summary-label">Taxable Amount</span>
            <span className="gstr-report__summary-value">₹{totals.taxable.toFixed(2)}</span>
          </span>
        </article>
        <article className="gstr-report__summary-card gstr-report__summary-card--tax">
          <span className="gstr-report__summary-icon" aria-hidden="true">
            <Calculator size={23} />
          </span>
          <span className="gstr-report__summary-copy">
            <span className="gstr-report__summary-label">Total Tax</span>
            <span className="gstr-report__summary-value">₹{totals.tax.toFixed(2)}</span>
          </span>
        </article>
        <article className="gstr-report__summary-card gstr-report__summary-card--total">
          <span className="gstr-report__summary-icon" aria-hidden="true">
            <FileText size={23} />
          </span>
          <span className="gstr-report__summary-copy">
            <span className="gstr-report__summary-label">Total Invoice Value</span>
            <span className="gstr-report__summary-value">₹{totals.total.toFixed(2)}</span>
          </span>
        </article>
      </div>

      <div className="gstr-report__table-card">
        <div className="gstr-report__table-scroll">
          <table className="gstr-report__table">
            <colgroup>
              <col style={{ width: "5%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "9%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>S.No.</th>
                <th>Invoice / Date</th>
                <th>Customer / Phone</th>
                <th>State</th>
                <th>Product</th>
                <th className="gstr-report__numeric">Qty</th>
                <th className="gstr-report__numeric">Taxable</th>
                <th>Tax / CGST / SGST / IGST</th>
                <th className="gstr-report__numeric">Total</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="gstr-report__empty">
                    Loading customer data...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="gstr-report__empty">
                    No customer data available.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                <tr key={`${row.invoice_number}-${idx}`}>
                  <td className="gstr-report__numeric" data-label="S.No.">
                    <span className="gstr-report__serial">
                      {(currentPage - 1) * PAGE_SIZE + idx + 1}
                    </span>
                  </td>
                  <td data-label="Invoice / Date">
                    <span className="gstr-report__cell-content">
                      <span className="gstr-report__primary-cell">{row.invoice_number}</span>
                      <span className="gstr-report__secondary-cell">Date: {row.invoice_date}</span>
                    </span>
                  </td>
                  <td data-label="Customer / Phone">
                    <span className="gstr-report__cell-content">
                      <span className="gstr-report__primary-cell">{row.customer_name}</span>
                      <span className="gstr-report__secondary-cell">Mobile: {row.customer_phone}</span>
                    </span>
                  </td>
                  <td className="gstr-report__state" data-label="State">
                    <span className="gstr-report__state-badge">{row.state || "—"}</span>
                  </td>
                  <td className="gstr-report__product" data-label="Product">
                    {getProductLabel(row.product_name)}
                  </td>
                  <td className="gstr-report__numeric" data-label="Qty">{row.quantity}</td>
                  <td
                    className="gstr-report__numeric gstr-report__taxable"
                    data-label="Taxable"
                  >
                    ₹{Number(row.taxable_amount || 0).toFixed(2)}
                  </td>
                  <td data-label="Tax details">
                    <span className="gstr-report__cell-content">
                      <span className="gstr-report__primary-cell">
                        {Number(row.tax_rate || 0).toFixed(1)}% · ₹
                        {Number(row.tax_value || 0).toFixed(2)}
                      </span>
                      <span className="gstr-report__secondary-cell gstr-report__tax-split">
                        CGST ₹{Number(row.cgst || 0).toFixed(2)} · SGST ₹
                        {Number(row.sgst || 0).toFixed(2)} · IGST ₹
                        {Number(row.igst || 0).toFixed(2)}
                      </span>
                    </span>
                  </td>
                  <td className="gstr-report__numeric gstr-report__total" data-label="Total">
                    <span className="gstr-report__total-badge">
                      ₹{Number(row.total_amount || 0).toFixed(2)}
                    </span>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <footer className="gstr-report__pagination">
          <span>
            Showing <strong>{firstVisibleRow}–{lastVisibleRow}</strong> of{" "}
            <strong>{filteredRows.length}</strong> orders
          </span>
          <div className="gstr-report__page-controls">
            <button
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1 || loading}
              aria-label="Previous page"
            >
              Previous
            </button>
            <span>
              Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
            </span>
            <button
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={currentPage === totalPages || loading}
              aria-label="Next page"
            >
              Next
            </button>
          </div>
        </footer>
      </div>
      </section>
    </>
  );
};

export default GstR1Template;