// src/pages/Admin/Admin/Dashboard.jsx
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import AdminHeader from "./DashComps/AdminHeader";
import AdminSidebar from "./DashComps/AdminSidebar";

// Workspaces
import BlogsWorkspace from "./Blogs";
import StaffMgmnt from "./StaffMgmnt";
import ProductsWorkspace from "./Products";
import StockMgmnt from "./StockMgmnt";
import NewsWorkspace from "./News";
import OrdersWorkspace from "./Orders";
import LogisticsWorkspace from "./Logistics";
import TransactionsWorkspace from "./Transactions";
import ReviewWorkspace from "./Reviews";
import CustomerWorkspace from "./Customers";
import CouponsWorkspace from "./CreateCoupon";
import HBList from "./DashComps/HBList";
import Announcements from "./Announcements";
import PageMeta from "../../../components/PageMeta";
import CreateWhatsappCampaign from "./CreateWhatsappCampaign";

// Apne shop.js ke exact relative path se replace karein
import { getAdminDashboard } from "../../../api/shop";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { tab, subTab } = useParams();

  // 1. FUTURE-PROOF NAVIGATION REGISTRY
  const navRegistry = [
    {
      name: "Dashboard",
      path: "/admin/dashboard/main/overview",
      isExternalPage: false,
    },
    {
      name: "Products",
      path: "/admin/dashboard/products/",
      isExternalPage: false,
    },
    {
      name: "Inventory",
      path: "/admin/dashboard/inventory/",
      isExternalPage: false,
    },
    {
      name: "Orders",
      path: "/admin/dashboard/orders/",
      isExternalPage: false,
    },
    {
      name: "Logistics",
      path: "/admin/dashboard/logistics/",
      isExternalPage: false,
    },
    {
      name: "Customers",
      path: "/admin/dashboard/customers/",
      isExternalPage: false,
    },
    {
      name: "Reviews",
      path: "/admin/dashboard/reviews/",
      isExternalPage: false,
    },
    {
      name: "Coupons",
      path: "/admin/dashboard/coupons/",
      isExternalPage: false,
    },
    {
      name: "Grievances",
      path: "/admin/dashboard/grievances/",
      isExternalPage: false,
    },
    {
      name: "Blogs",
      path: "/admin/dashboard/blogs/",
      isExternalPage: false,
    },
    {
      name: "News",
      path: "/admin/dashboard/news/",
      isExternalPage: false,
    },
    {
      name: "Transactions",
      path: "/admin/dashboard/transactions/",
      isExternalPage: false,
    },
    {
      name: "Staff Management",
      path: "/admin/dashboard/staff/",
      isExternalPage: false,
    },
  ];

  // Dynamic sub-navigation mapping
  const sidebarSubLinks = {
    Dashboard: ["Overview", "Homepage Banners", "Sales Reports"],
    Products: ["All Products", "Add New Product", "Categories", "Discounts"],
    Inventory: ["Stock Levels", "Warehouses"],
    Orders: ["All Orders", "Create Whatsapp Campaign"],
    Logistics: ["Overview", "Financials", "Saved Addresses", "Audit Logs"],
    Customers: ["Customer List", "Customer Segments", "Loyalty Program"],
    Reviews: ["All Reviews", "Pending Approval", "Reported"],
    Coupons: ["All Coupons", "Create Coupon"],
    Grievances: ["Active Tickets", "Resolved", "Automated Responses"],
    Blogs: [
      "Blog Analytics",
      "Pending Approval",
      "Published Blogs",
      "Push Blogs",
      "Authors",
    ],
    Transactions: ["Overview", "Transaction List"],
    News: ["Published news", "Announcements"],
    "Staff Management": ["All Staff", "Roles & Permissions", "Activity Logs"],
  };

  const [activeTab, setActiveTab] = useState("Dashboard");
  const [activeSubTab, setActiveSubTab] = useState("Overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Real Dashboard API State
  const [days, setDays] = useState(30);
  const [chartRange, setChartRange] = useState("this_month");
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const navLinkNames = navRegistry.map((item) => item.name);

  // 2. URL SYNC
  useEffect(() => {
    const matchedRegistryItem = navRegistry.find(
      (item) => item.isExternalPage && location.pathname.startsWith(item.path),
    );

    if (matchedRegistryItem) {
      setActiveTab(matchedRegistryItem.name);
      if (!activeSubTab && sidebarSubLinks[matchedRegistryItem.name]) {
        setActiveSubTab(sidebarSubLinks[matchedRegistryItem.name][0]);
      }
    } else if (tab) {
      const cleanTabName = navLinkNames.find(
        (n) => n.toLowerCase().replace(/\s+/g, "-") === tab,
      );
      if (cleanTabName) {
        setActiveTab(cleanTabName);

        if (subTab) {
          const cleanSubName = sidebarSubLinks[cleanTabName]?.find(
            (s) => s.toLowerCase().replace(/\s+/g, "-") === subTab,
          );
          if (cleanSubName) setActiveSubTab(cleanSubName);
        }
      }
    }
  }, [location.pathname, tab, subTab]);

  // 3. FETCH REAL OVERVIEW DATA (sirf Dashboard -> Overview active hone par)
  useEffect(() => {
    if (activeTab !== "Dashboard" || activeSubTab !== "Overview") return;

    let isActive = true;
    setDashboardLoading(true);
    setDashboardError("");

    getAdminDashboard(days, chartRange)
      .then((data) => {
        if (isActive) setDashboardData(data);
      })
      .catch((err) => {
        if (isActive) {
          setDashboardError(
            err?.message || "Failed to load dashboard data. Please try again.",
          );
        }
      })
      .finally(() => {
        if (isActive) setDashboardLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [activeTab, activeSubTab, days, chartRange, reloadKey]);

  const handleTabChange = (tabName) => {
    const targetRoute = navRegistry.find((item) => item.name === tabName);
    if (!targetRoute) return;

    if (targetRoute.isExternalPage) {
      setActiveTab(tabName);
      if (sidebarSubLinks[tabName]) {
        setActiveSubTab(sidebarSubLinks[tabName][0]);
      }
      navigate(targetRoute.path);
    } else {
      const urlTab = tabName.toLowerCase().replace(/\s+/g, "-");
      const firstSubTab = sidebarSubLinks[tabName]
        ? sidebarSubLinks[tabName][0]
        : "overview";
      const urlSubTab = firstSubTab.toLowerCase().replace(/\s+/g, "-");

      setActiveTab(tabName);
      setActiveSubTab(firstSubTab);
      navigate(`/admin/dashboard/${urlTab}/${urlSubTab}`);
    }
  };

  const handleSubTabChange = (subTabName) => {
    setActiveSubTab(subTabName);
    const urlTab = activeTab.toLowerCase().replace(/\s+/g, "-");
    const urlSubTab = subTabName.toLowerCase().replace(/\s+/g, "-");

    const currentRoute = navRegistry.find((item) => item.name === activeTab);
    if (currentRoute && !currentRoute.isExternalPage) {
      navigate(`/admin/dashboard/${urlTab}/${urlSubTab}`);
    }
  };

  const isOverviewInitialLoading = dashboardLoading && !dashboardData;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12 pt-0">
      <PageMeta
        title={`${activeTab} | EatPur Admin`}
        description={`Manage ${activeTab.toLowerCase()} and store operations in the EatPur Naturals admin dashboard.`}
        noIndex
      />
      <AdminHeader
        navLinks={navLinkNames}
        activeTab={activeTab}
        handleTabChange={handleTabChange}
      />

      <div
        className={`${["Customers", "Orders"].includes(activeTab) ? `max-w-none w-full md:gap-0 transition-[width,margin] duration-300 ${isSidebarOpen ? "md:ml-64 md:w-[calc(100%-16rem)]" : ""}` : "max-w-7xl mx-auto"} px-4 sm:px-6 lg:px-8 mt-8 flex flex-col md:flex-row gap-8`}
      >
        <AdminSidebar
          activeTab={activeTab}
          activeSubTab={activeSubTab}
          setActiveSubTab={handleSubTabChange}
          sidebarSubLinks={sidebarSubLinks}
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen((open) => !open)}
        />

        <main className="min-w-0 flex-1 space-y-6 overflow-hidden">
          {activeTab === "Dashboard" && activeSubTab === "Overview" && (
            <>
              {/* Overview Top Bar: Title + Global Days Filter + Refresh */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">
                    Dashboard
                  </h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Welcome back! Here&apos;s what&apos;s happening with your
                    business today.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <select
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 shadow-sm focus:outline-none focus:border-emerald-600 cursor-pointer"
                  >
                    <option value={7}>Last 7 Days</option>
                    <option value={30}>Last 30 Days</option>
                    <option value={90}>Last 90 Days</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    disabled={dashboardLoading}
                    className="bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors cursor-pointer"
                  >
                    {dashboardLoading ? "Loading..." : "Refresh"}
                  </button>
                </div>
              </div>

              {/* API Error Banner */}
              {dashboardError && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-sm text-rose-700">{dashboardError}</p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Content with subtle fade when refetching */}
              <div
                className={`space-y-6 transition-opacity duration-200 ${dashboardLoading && dashboardData ? "opacity-70" : "opacity-100"}`}
              >
                <div className="w-full">
                  <KpiCards
                    kpis={dashboardData?.kpis}
                    days={days}
                    loading={isOverviewInitialLoading}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <RevenueChart
                      revenueAnalytics={dashboardData?.revenue_analytics}
                      chartRange={chartRange}
                      onChartRangeChange={setChartRange}
                      loading={isOverviewInitialLoading}
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <TopProducts
                      products={dashboardData?.top_products || []}
                      loading={isOverviewInitialLoading}
                      onViewAll={() => handleTabChange("Products")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <RecentOrders
                      orders={dashboardData?.recent_orders || []}
                      loading={isOverviewInitialLoading}
                      onViewAll={() => handleTabChange("Orders")}
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <RecentGrievances
                      grievances={dashboardData?.recent_grievances || []}
                      loading={isOverviewInitialLoading}
                      onViewAll={() => handleTabChange("Grievances")}
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "Dashboard" && activeSubTab === "Homepage Banners" && (
            <HBList />
          )}

          {activeTab === "Products" && (
            <ProductsWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Inventory" && (
            <StockMgmnt activeSubTab={activeSubTab} />
          )}
          {activeTab === "Orders" && activeSubTab === "All Orders" && (
            <OrdersWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Logistics" && (
            <LogisticsWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Blogs" && (
            <BlogsWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "News" && activeSubTab === "Published news" && (
            <NewsWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "News" && activeSubTab === "Announcements" && (
            <Announcements activeSubTab={activeSubTab} />
          )}
          {activeTab === "Transactions" && (
            <TransactionsWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Staff Management" && (
            <StaffMgmnt activeSubTab={activeSubTab} />
          )}
          {activeTab === "Reviews" && (
            <ReviewWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Coupons" && (
            <CouponsWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Customers" && (
            <CustomerWorkspace activeSubTab={activeSubTab} />
          )}
          {activeTab === "Orders" &&
            activeSubTab === "Create Whatsapp Campaign" && (
              <CreateWhatsappCampaign activeSubTab={activeSubTab} />
            )}
        </main>
      </div>
    </div>
  );
}

// ==========================================
// HELPERS
// ==========================================

function formatINR(value, fractionDigits = 2) {
  const num = Number(value) || 0;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`;
}

function formatNumber(value) {
  return (Number(value) || 0).toLocaleString("en-IN");
}

function formatCompactINR(value) {
  const num = Number(value) || 0;
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  }
  if (num >= 1000) {
    return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  }
  return `₹${Math.round(num)}`;
}

// Convert backend DD/MM/YYYY to YYYY-MM-DD for date input filtering
function toIsoDate(ddmmyyyy) {
  if (!ddmmyyyy) return "";
  const parts = String(ddmmyyyy).split("/");
  if (parts.length !== 3) return "";
  const [dd, mm, yyyy] = parts;
  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

function getNiceMax(val) {
  if (val <= 0) return 1000;
  const mag = Math.pow(10, Math.floor(Math.log10(val)));
  const nice = Math.ceil((val * 1.1) / mag) * mag;
  return nice < 4 ? 4 : nice;
}

function buildSmoothPath(coords) {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = (prev.x + curr.x) / 2;
    d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

function getOrderStatusBadge(status) {
  const key = String(status || "UNKNOWN").toUpperCase();
  if (key === "PAID") return "bg-emerald-100 text-emerald-700";
  if (key === "PENDING") return "bg-amber-100 text-amber-700";
  if (key === "FAILED" || key === "CANCELLED") return "bg-rose-100 text-rose-700";
  if (key === "REFUNDED") return "bg-slate-200 text-slate-700";
  return "bg-slate-100 text-slate-600";
}

function getGrievanceStatusBadge(status) {
  const key = String(status || "").toLowerCase();
  if (key === "open") return "bg-rose-100 text-rose-700";
  if (key === "in progress") return "bg-blue-100 text-blue-700";
  if (key === "resolved") return "bg-emerald-100 text-emerald-700";
  if (key === "pending") return "bg-amber-100 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

// ==========================================
// 1. KPI CARDS (with Sparkline Mini Bars)
// ==========================================

function KpiCards({ kpis, days, loading }) {
  const periodLabel =
    days === 30 ? "from last month" : `from prev ${days} days`;

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm animate-pulse"
          >
            <div className="h-4 w-24 bg-slate-200 rounded mb-3" />
            <div className="h-8 w-28 bg-slate-200 rounded mb-3" />
            <div className="h-3 w-32 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: "Total Revenue",
      value: formatINR(kpis?.total_revenue?.value),
      change: Number(kpis?.total_revenue?.change_percent) || 0,
      sparkline: kpis?.total_revenue?.sparkline || [0, 0, 0, 0, 0, 0],
      barColor: "bg-emerald-400",
      badgeBg: "bg-emerald-50 text-emerald-600",
      invertTrend: false,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12l1 13H5L6 7z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 7a3 3 0 016 0" />
        </svg>
      ),
    },
    {
      title: "Total Orders",
      value: formatNumber(kpis?.total_orders?.value),
      change: Number(kpis?.total_orders?.change_percent) || 0,
      sparkline: kpis?.total_orders?.sparkline || [0, 0, 0, 0, 0, 0],
      barColor: "bg-blue-400",
      badgeBg: "bg-blue-50 text-blue-600",
      invertTrend: false,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h2l2.4 10.4a2 2 0 002 1.6h8.2a2 2 0 002-1.6L21 7H6" />
          <circle cx="9.5" cy="19.5" r="1.25" />
          <circle cx="17.5" cy="19.5" r="1.25" />
        </svg>
      ),
    },
    {
      title: "New Customers",
      value: formatNumber(kpis?.new_customers?.value),
      change: Number(kpis?.new_customers?.change_percent) || 0,
      sparkline: kpis?.new_customers?.sparkline || [0, 0, 0, 0, 0, 0],
      barColor: "bg-amber-400",
      badgeBg: "bg-amber-50 text-amber-600",
      invertTrend: false,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1" />
          <circle cx="9" cy="7" r="3.5" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M22 19v-1a4 4 0 00-3-3.87" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 3.13a3.5 3.5 0 010 6.74" />
        </svg>
      ),
    },
    {
      title: "Pending Orders",
      value: formatNumber(kpis?.pending_orders?.value),
      change: Number(kpis?.pending_orders?.change_percent) || 0,
      sparkline: kpis?.pending_orders?.sparkline || [0, 0, 0, 0, 0, 0],
      barColor: "bg-violet-400",
      badgeBg: "bg-violet-50 text-violet-600",
      invertTrend: true,
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
        </svg>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((kpi) => {
        const isUp = kpi.change >= 0;
        const isGood = kpi.invertTrend ? kpi.change <= 0 : kpi.change >= 0;
        const bars = Array.isArray(kpi.sparkline) ? kpi.sparkline : [];
        const maxBar = Math.max(...bars.map((v) => Number(v) || 0), 0);

        return (
          <div
            key={kpi.title}
            className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow flex items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5 mb-2">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${kpi.badgeBg}`}>
                  {kpi.icon}
                </div>
                <h3 className="text-sm font-medium text-slate-500 truncate">
                  {kpi.title}
                </h3>
              </div>

              <div className="text-2xl font-bold text-slate-800 truncate">
                {kpi.value}
              </div>

              <p
                className={`text-xs font-medium mt-2 ${
                  isGood ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {isUp ? "↑ +" : "↓ "}
                {kpi.change}%{" "}
                <span className="text-slate-400 font-normal">
                  {periodLabel}
                </span>
              </p>
            </div>

            {/* Sparkline Mini Bars */}
            <div className="flex items-end gap-1 h-12 shrink-0" aria-hidden="true">
              {bars.map((val, idx) => {
                const num = Number(val) || 0;
                const heightPct =
                  maxBar > 0 && num > 0
                    ? Math.max(18, Math.round((num / maxBar) * 100))
                    : 10;
                return (
                  <div
                    key={idx}
                    style={{ height: `${heightPct}%` }}
                    title={String(num)}
                    className={`w-2 rounded-t-sm transition-all ${
                      num > 0 ? kpi.barColor : "bg-slate-100"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// 2. REVENUE ANALYTICS (Interactive SVG Chart)
// ==========================================

function RevenueChart({ revenueAnalytics, chartRange, onChartRangeChange, loading }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const rangeOptions = [
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "last_3_months", label: "Last 3 Months" },
  ];

  const points = Array.isArray(revenueAnalytics?.points)
    ? revenueAnalytics.points
    : [];

  const maxRevenue = useMemo(
    () => Math.max(...points.map((p) => Number(p.revenue) || 0), 0),
    [points],
  );

  const yMax = getNiceMax(maxRevenue);

  const width = 640;
  const height = 250;
  const pad = { top: 34, right: 20, bottom: 32, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const baselineY = pad.top + plotH;

  const coords = useMemo(() => {
    if (points.length === 0) return [];
    return points.map((p, idx) => {
      const val = Number(p.revenue) || 0;
      const x =
        points.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (points.length - 1)) * plotW;
      const y = baselineY - (val / yMax) * plotH;
      return { ...p, value: val, x, y, idx };
    });
  }, [points, yMax, plotW, plotH, baselineY]);

  const peakIndex = useMemo(() => {
    if (maxRevenue <= 0 || coords.length === 0) return null;
    const apiPeakIso = revenueAnalytics?.peak?.iso_date;
    if (apiPeakIso && Number(revenueAnalytics?.peak?.revenue) > 0) {
      const found = coords.findIndex((c) => c.iso_date === apiPeakIso);
      if (found >= 0) return found;
    }
    let best = 0;
    for (let i = 1; i < coords.length; i++) {
      if (coords[i].value > coords[best].value) best = i;
    }
    return best;
  }, [coords, maxRevenue, revenueAnalytics]);

  const activeIdx =
    hoveredIdx !== null && hoveredIdx < coords.length ? hoveredIdx : peakIndex;
  const activePoint = activeIdx !== null ? coords[activeIdx] : null;

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${baselineY} L ${coords[0].x} ${baselineY} Z`
      : "";

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: yMax * ratio,
    y: baselineY - ratio * plotH,
  }));

  const xLabelIndices = useMemo(() => {
    if (coords.length === 0) return [];
    if (coords.length <= 6) return coords.map((_, i) => i);
    const step = Math.ceil((coords.length - 1) / 5);
    const out = [];
    for (let i = 0; i < coords.length; i += step) out.push(i);
    const lastIdx = coords.length - 1;
    if (out[out.length - 1] !== lastIdx) {
      if (lastIdx - out[out.length - 1] < step * 0.4) {
        out[out.length - 1] = lastIdx;
      } else {
        out.push(lastIdx);
      }
    }
    return out;
  }, [coords]);

  const hitWidth =
    coords.length > 1 ? plotW / (coords.length - 1) : plotW;

  const tooltipX = activePoint
    ? Math.min(Math.max(activePoint.x, pad.left + 46), width - pad.right - 46)
    : 0;
  const tooltipY = activePoint ? Math.max(activePoint.y - 34, 4) : 0;

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm h-full min-h-[350px] flex flex-col">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold text-slate-800">
          Revenue Analytics
        </h2>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full">
          {rangeOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                onChartRangeChange(opt.key);
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                chartRange === opt.key
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 bg-slate-50 rounded-lg animate-pulse min-h-[250px]" />
      ) : coords.length === 0 ? (
        <div className="flex-1 border border-dashed border-slate-200 rounded-lg flex items-center justify-center bg-slate-50/60 min-h-[250px]">
          <p className="text-sm text-slate-400">
            No revenue data available for this range.
          </p>
        </div>
      ) : (
        <div className="relative flex-1 flex flex-col justify-center">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[250px] overflow-visible"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="revenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines + Y Labels */}
            {yTicks.map((tick, i) => (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={tick.y}
                  x2={width - pad.right}
                  y2={tick.y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {formatCompactINR(tick.value)}
                </text>
              </g>
            ))}

            {/* Area & Line */}
            {areaPath && <path d={areaPath} fill="url(#revenueAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#16a34a"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}

            {/* Data Dots */}
            {coords.length <= 35 &&
              coords.map((c) => (
                <circle
                  key={c.iso_date || c.idx}
                  cx={c.x}
                  cy={c.y}
                  r={activeIdx === c.idx ? 5 : 2.5}
                  className="transition-all"
                  fill={activeIdx === c.idx ? "#ffffff" : "#16a34a"}
                  stroke="#16a34a"
                  strokeWidth={activeIdx === c.idx ? 2.5 : 0}
                />
              ))}

            {/* Vertical Guide + Active Dot */}
            {activePoint && (
              <>
                <line
                  x1={activePoint.x}
                  y1={activePoint.y}
                  x2={activePoint.x}
                  y2={baselineY}
                  stroke="#86efac"
                  strokeDasharray="3 3"
                  strokeWidth="1.5"
                />
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r="5.5"
                  fill="#ffffff"
                  stroke="#16a34a"
                  strokeWidth="3"
                />
                <g transform={`translate(${tooltipX - 44}, ${tooltipY})`}>
                  <rect width="88" height="24" rx="12" fill="#15803d" />
                  <text
                    x="44"
                    y="15.5"
                    textAnchor="middle"
                    className="fill-white text-[10.5px] font-semibold"
                  >
                    {formatINR(activePoint.value, activePoint.value % 1 === 0 ? 0 : 2)}
                  </text>
                </g>
              </>
            )}

            {/* X-Axis Labels */}
            {xLabelIndices.map((idx) => (
              <text
                key={idx}
                x={coords[idx].x}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {coords[idx].date}
              </text>
            ))}

            {/* Invisible Hover Hit Strips */}
            {coords.map((c) => (
              <rect
                key={`hit-${c.idx}`}
                x={Math.max(pad.left, c.x - hitWidth / 2)}
                y={pad.top}
                width={hitWidth}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoveredIdx(c.idx)}
              />
            ))}
          </svg>

          {maxRevenue === 0 && (
            <p className="text-center text-xs text-slate-400 mt-2">
              Is selected period mein abhi koi PAID order revenue nahi hai.
            </p>
          )}
          {hoveredIdx !== null && activePoint && (
            <p className="text-center text-xs text-slate-500 mt-1">
              {activePoint.date}:{" "}
              <span className="font-semibold text-emerald-700">
                {formatINR(activePoint.value)}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 3. TOP PRODUCTS
// ==========================================

function TopProducts({ products, loading, onViewAll }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm h-full min-h-[350px] flex flex-col">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-semibold text-slate-800">Top Products</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-sm text-emerald-600 font-medium hover:text-emerald-700 cursor-pointer"
        >
          View All →
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-slate-200" />
                <div>
                  <div className="h-4 w-24 bg-slate-200 rounded mb-1.5" />
                  <div className="h-3 w-16 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="h-4 w-12 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <p className="text-sm text-slate-400">
            Selected period mein koi paid product sales nahi hain.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-3">
          {products.map((product) => (
            <ProductRow key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductRow({ product }) {
  const [imgFailed, setImgFailed] = useState(false);
  const growth = Number(product.growth_percent) || 0;
  const isUp = growth >= 0;

  const spark = Array.isArray(product.sparkline) ? product.sparkline : [];
  const maxSpark = Math.max(...spark.map((v) => Number(v) || 0), 0);
  const sparkCoords = spark.map((v, i) => ({
    x: spark.length <= 1 ? 32 : (i / (spark.length - 1)) * 64,
    y: maxSpark > 0 ? 22 - ((Number(v) || 0) / maxSpark) * 18 : 20,
  }));
  const sparkPath = buildSmoothPath(sparkCoords);

  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50/70 border border-slate-100 hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {product.image && !imgFailed ? (
          <img
            src={product.image}
            alt={product.name}
            onError={() => setImgFailed(true)}
            className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
          />
        ) : (
          <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center justify-center border border-emerald-100 shrink-0">
            {(product.name || "P").charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 truncate">
            {product.name}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatINR(product.price, Number(product.price) % 1 === 0 ? 0 : 2)} •{" "}
            {formatNumber(product.total_sold)} sold
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`text-xs font-semibold ${
            isUp ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {isUp ? "↑" : "↓"} {Math.abs(growth)}%
        </span>

        {sparkPath && (
          <svg viewBox="0 0 64 24" className="w-12 h-6 hidden sm:block">
            <path
              d={sparkPath}
              fill="none"
              stroke={isUp ? "#10b981" : "#f43f5e"}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 4. RECENT ORDERS
// ==========================================

function RecentOrders({ orders, loading, onViewAll }) {
  const [exactDate, setExactDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const statuses = useMemo(() => {
    const found = new Set(
      orders.map((o) => String(o.payment_status || "").toUpperCase()).filter(Boolean),
    );
    ["PAID", "PENDING", "FAILED"].forEach((s) => found.add(s));
    return Array.from(found);
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderStatus = String(order.payment_status || "").toUpperCase();
      const matchesStatus =
        statusFilter === "ALL" || orderStatus === statusFilter;

      const iso = toIsoDate(order.date);
      let matchesDate = true;
      if (exactDate) {
        matchesDate = iso === exactDate;
      } else if (startDate && endDate) {
        matchesDate = iso >= startDate && iso <= endDate;
      } else if (startDate) {
        matchesDate = iso >= startDate;
      } else if (endDate) {
        matchesDate = iso <= endDate;
      }

      return matchesStatus && matchesDate;
    });
  }, [orders, exactDate, startDate, endDate, statusFilter]);

  const hasActiveFilter =
    exactDate || startDate || endDate || statusFilter !== "ALL";

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm h-full min-h-[400px] flex flex-col">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-semibold text-slate-800">Recent Orders</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-sm text-emerald-600 font-medium hover:text-emerald-700 cursor-pointer"
        >
          View All →
        </button>
      </div>

      {/* Filters Toolbar (Real Fields Only: Date & Payment Status) */}
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 mb-5 flex flex-wrap gap-3 items-end justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              Exact Date
            </label>
            <input
              type="date"
              value={exactDate}
              onChange={(e) => {
                setExactDate(e.target.value);
                setStartDate("");
                setEndDate("");
              }}
              className="bg-white border border-slate-200 rounded-md px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setExactDate("");
              }}
              className="bg-white border border-slate-200 rounded-md px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setExactDate("");
              }}
              className="bg-white border border-slate-200 rounded-md px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-md px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600 cursor-pointer"
            >
              <option value="ALL">All Status</option>
              {statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setExactDate("");
              setStartDate("");
              setEndDate("");
              setStatusFilter("ALL");
            }}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 px-3 py-1.5 rounded-md transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3 flex-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto flex-1 md:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-2 font-semibold">#</th>
                  <th className="pb-3 pr-2 font-semibold">Order Info</th>
                  <th className="pb-3 pr-2 font-semibold">Customer</th>
                  <th className="pb-3 pr-2 font-semibold">Amount</th>
                  <th className="pb-3 pr-2 font-semibold">Payment</th>
                  <th className="pb-3 pr-2 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-700">
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((row, index) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-50 last:border-none hover:bg-slate-50/70"
                    >
                      <td className="py-3.5 pr-2 text-slate-400">
                        {row.serial ?? index + 1}
                      </td>
                      <td className="py-3.5 pr-2">
                        <p className="font-semibold text-slate-900">
                          {row.order_number || `#ORD-${row.id}`}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {row.date || "—"}
                        </p>
                      </td>
                      <td className="py-3.5 pr-2">
                        <p className="font-medium text-slate-800">
                          {row.customer_name || "Guest"}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {row.customer_phone || "N/A"}
                        </p>
                      </td>
                      <td className="py-3.5 pr-2 font-semibold text-slate-800">
                        {formatINR(row.amount)}
                      </td>
                      <td className="py-3.5 pr-2 text-xs font-medium text-slate-600">
                        {row.payment || "—"}
                      </td>
                      <td className="py-3.5 pr-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getOrderStatusBadge(row.payment_status)}`}
                        >
                          {row.payment_status || "UNKNOWN"}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          onClick={onViewAll}
                          title="Open Orders"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 text-slate-500 hover:text-emerald-700 hover:border-emerald-300 transition-colors cursor-pointer"
                        >
                          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
                            <circle cx="12" cy="12" r="2.5" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-8 text-slate-400 text-sm"
                    >
                      {orders.length === 0
                        ? "No recent orders found."
                        : "No orders match your selected filters."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filteredOrders.length > 0 ? (
              filteredOrders.map((row) => (
                <article
                  key={row.id}
                  className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Order</p>
                      <h3 className="mt-0.5 font-semibold text-slate-900">
                        {row.order_number || `#ORD-${row.id}`}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${getOrderStatusBadge(row.payment_status)}`}
                    >
                      {row.payment_status || "UNKNOWN"}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Customer</dt>
                      <dd className="mt-0.5 break-words text-slate-700">
                        {row.customer_name || "Guest"}
                        {row.customer_phone && (
                          <span className="block text-xs text-slate-400">
                            {row.customer_phone}
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Payment</dt>
                      <dd className="mt-0.5 text-slate-700">
                        {row.payment || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Date</dt>
                      <dd className="mt-0.5 text-slate-700">
                        {row.date || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Amount</dt>
                      <dd className="mt-0.5 font-semibold text-slate-800">
                        {formatINR(row.amount)}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">
                {orders.length === 0
                  ? "No recent orders found."
                  : "No orders match your selected filters."}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ==========================================
// 5. RECENT GRIEVANCES
// ==========================================

function RecentGrievances({ grievances, loading, onViewAll }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm h-full min-h-[400px] flex flex-col">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-semibold text-slate-800">
          Recent Grievances
        </h2>
        <button
          type="button"
          onClick={onViewAll}
          className="text-sm text-emerald-600 font-medium hover:text-emerald-700 cursor-pointer"
        >
          View All →
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : grievances.length === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <div>
            <p className="text-sm font-medium text-slate-500">
              No recent grievances
            </p>
           
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-4">
          {grievances.map((item) => (
            <div
              key={item.id || item.ticket_id}
              className="flex gap-3 items-start justify-between border-b border-slate-50 pb-4 last:border-none last:pb-0"
            >
              <div className="flex gap-3 items-start min-w-0">
                <div className="w-9 h-9 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 font-bold text-sm shrink-0 border border-rose-100">
                  !
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-slate-800 truncate">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {[item.ticket_id, item.time_ago].filter(Boolean).join(" • ")}
                  </p>
                </div>
              </div>

              {item.status && (
                <span
                  className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${getGrievanceStatusBadge(item.status)}`}
                >
                  {item.status}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}