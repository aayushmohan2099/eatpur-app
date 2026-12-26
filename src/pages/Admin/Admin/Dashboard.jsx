// src/pages/Admin/Admin/Dashboard.jsx
import React, { useState, useEffect, useMemo, useRef } from "react";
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
import GstR1Template from "./GstR1Template";
//import adminDashboardBackground from "../../../assets/Admin Dashboard Background(1).png";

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
    {
      name: "GST-R1-Report",
      path: "/admin/dashboard/gstr1/",
      isExternalPage: false,
    }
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

  // 3. FETCH REAL OVERVIEW DATA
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
    <div
      className="min-h-screen bg-cover bg-center bg-fixed bg-no-repeat font-sans pb-14 pt-0"
      // style={{ backgroundImage: `url("${adminDashboardBackground}")` }}
    >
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
        className={`${["Customers", "Orders"].includes(activeTab) ? `max-w-none w-full md:gap-0 transition-[width,margin] duration-300 ${isSidebarOpen ? "md:ml-64 md:w-[calc(100%-16rem)]" : ""}` : "max-w-[1440px] mx-auto"} px-4 sm:px-6 lg:px-8 mt-7 flex flex-col md:flex-row gap-7`}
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
              {/* Executive Overview Header */}
              <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/70 shadow-sm px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
                <div>
                  <div className="flex items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                      Dashboard Overview
                    </h1>
                    <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-1">
                    Welcome back! Here&apos;s what&apos;s happening with your
                    store today.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 text-slate-400 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                    <select
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                      className="appearance-none bg-slate-50 hover:bg-white border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-sm font-medium text-slate-700 shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all cursor-pointer"
                    >
                      <option value={7}>Last 7 Days</option>
                      <option value={30}>Last 30 Days</option>
                      <option value={90}>Last 90 Days</option>
                    </select>
                    <svg
                      viewBox="0 0 20 20"
                      className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    disabled={dashboardLoading}
                    className="inline-flex items-center gap-2 bg-slate-900 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl px-4 py-2 text-sm font-medium shadow-sm transition-all cursor-pointer"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className={`w-4 h-4 ${dashboardLoading ? "animate-spin" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h5M20 20v-5h-5M5.6 15A8 8 0 0019 12M18.4 9A8 8 0 005 12"
                      />
                    </svg>
                    <span>{dashboardLoading ? "Syncing..." : "Refresh"}</span>
                  </button>
                </div>
              </div>

              {/* API Error Banner */}
              {dashboardError && (
                <div className="bg-rose-50/90 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 font-bold text-sm">
                      !
                    </div>
                    <p className="text-sm font-medium text-rose-800">
                      {dashboardError}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className="self-start sm:self-auto px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Content with subtle fade when refetching */}
              <div
                className={`space-y-6 transition-opacity duration-300 ${dashboardLoading && dashboardData ? "opacity-65" : "opacity-100"}`}
              >
                <div className="w-full">
                  <KpiCards
                    kpis={dashboardData?.kpis}
                    days={days}
                    loading={isOverviewInitialLoading}
                  />
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2">
                    <RevenueChart
                      revenueAnalytics={dashboardData?.revenue_analytics}
                      chartRange={chartRange}
                      onChartRangeChange={setChartRange}
                      loading={isOverviewInitialLoading}
                    />
                  </div>
                  <div className="xl:col-span-1">
                    <TopProducts
                      products={dashboardData?.top_products || []}
                      loading={isOverviewInitialLoading}
                      onViewAll={() => handleTabChange("Products")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2">
                    <RecentOrders
                      orders={dashboardData?.recent_orders || []}
                      loading={isOverviewInitialLoading}
                      onViewAll={() => handleTabChange("Orders")}
                    />
                  </div>
                  <div className="xl:col-span-1">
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
          {activeTab === "GSTR-1 Report" && (
            <GstR1Template />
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

function toIsoDate(ddmmyyyy) {
  if (!ddmmyyyy) return "";
  const parts = String(ddmmyyyy).split("/");
  if (parts.length !== 3) return "";
  const [dd, mm, yyyy] = parts;
  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

function getNiceMax(val, minMax = 10000) {
  if (!val || val <= minMax) return minMax;
  const mag = Math.pow(10, Math.floor(Math.log10(val)));
  return Math.ceil((val * 1.1) / mag) * mag;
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

function getOrderStatusStyle(status) {
  const key = String(status || "UNKNOWN").toUpperCase();
  if (key === "PAID")
    return {
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      dot: "bg-emerald-500",
    };
  if (key === "PENDING")
    return {
      badge: "bg-amber-50 text-amber-700 border-amber-200/70",
      dot: "bg-amber-500",
    };
  if (key === "FAILED" || key === "CANCELLED")
    return {
      badge: "bg-rose-50 text-rose-700 border-rose-200/70",
      dot: "bg-rose-500",
    };
  if (key === "REFUNDED")
    return {
      badge: "bg-slate-100 text-slate-700 border-slate-200",
      dot: "bg-slate-500",
    };
  return {
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    dot: "bg-slate-400",
  };
}

function getGrievanceStatusBadge(status) {
  const key = String(status || "").toLowerCase();
  if (key === "open")
    return "bg-rose-50 text-rose-700 border border-rose-200/70";
  if (key === "in progress")
    return "bg-blue-50 text-blue-700 border border-blue-200/70";
  if (key === "resolved")
    return "bg-emerald-50 text-emerald-700 border border-emerald-200/70";
  if (key === "pending")
    return "bg-amber-50 text-amber-700 border border-amber-200/70";
  return "bg-slate-100 text-slate-600 border border-slate-200";
}

// ==========================================
// 1. UPGRADED KPI CARDS
// ==========================================

function KpiCards({ kpis, days, loading }) {
  const periodLabel = days === 30 ? "vs last month" : `vs prev ${days}d`;

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm animate-pulse"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-slate-200" />
              <div className="h-5 w-16 bg-slate-100 rounded-full" />
            </div>
            <div className="h-3.5 w-24 bg-slate-200 rounded mb-2" />
            <div className="h-8 w-32 bg-slate-200 rounded" />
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
      accent: "from-emerald-500 via-teal-400 to-emerald-600",
      barColor: "bg-emerald-400 group-hover:bg-emerald-500",
      softBg: "bg-emerald-50/70",
      iconBg: "bg-emerald-500 text-white shadow-emerald-200/70",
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
      accent: "from-blue-500 via-cyan-400 to-blue-600",
      barColor: "bg-blue-400 group-hover:bg-blue-500",
      softBg: "bg-blue-50/70",
      iconBg: "bg-blue-500 text-white shadow-blue-200/70",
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
      accent: "from-amber-500 via-orange-400 to-amber-500",
      barColor: "bg-amber-400 group-hover:bg-amber-500",
      softBg: "bg-amber-50/70",
      iconBg: "bg-amber-500 text-white shadow-amber-200/70",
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
      accent: "from-violet-500 via-purple-400 to-fuchsia-500",
      barColor: "bg-violet-400 group-hover:bg-violet-500",
      softBg: "bg-violet-50/70",
      iconBg: "bg-violet-500 text-white shadow-violet-200/70",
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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {cards.map((kpi) => {
        const isUp = kpi.change >= 0;
        const isGood = kpi.invertTrend ? kpi.change <= 0 : kpi.change >= 0;
        const bars = Array.isArray(kpi.sparkline) ? kpi.sparkline : [];
        const maxBar = Math.max(...bars.map((v) => Number(v) || 0), 0);

        return (
          <div
            key={kpi.title}
            className="group relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_28px_-10px_rgba(15,23,42,0.12)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-4"
          >
            {/* Top gradient accent bar */}
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${kpi.accent}`} />

            {/* Header Row: Icon + Trend Badge */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-md transition-transform duration-200 group-hover:scale-105 ${kpi.iconBg}`}
              >
                {kpi.icon}
              </div>

              <span
                className={`inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums border ${
                  isGood
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                    : "bg-rose-50 text-rose-700 border-rose-200/70"
                }`}
              >
                {isUp ? "↑" : "↓"} {isUp ? "+" : ""}
                {kpi.change}%
              </span>
            </div>

            {/* Value + Mini Bars */}
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">
                  {kpi.title}
                </h3>
                <div className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums truncate">
                  {kpi.value}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{periodLabel}</p>
              </div>

              {/* Sparkline Mini Bars */}
              <div
                className={`flex items-end gap-1 h-12 px-2 py-1.5 rounded-xl shrink-0 ${kpi.softBg}`}
                aria-hidden="true"
              >
                {bars.map((val, idx) => {
                  const num = Number(val) || 0;
                  const heightPct =
                    maxBar > 0 && num > 0
                      ? Math.max(22, Math.round((num / maxBar) * 100))
                      : 14;
                  return (
                    <div
                      key={idx}
                      style={{ height: `${heightPct}%` }}
                      title={String(num)}
                      className={`w-1.5 rounded-full transition-all duration-300 ${
                        num > 0 ? kpi.barColor : "bg-slate-200/80"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ==========================================
// 2. UPGRADED REVENUE ANALYTICS (₹0 - ₹10k Scale)
// ==========================================

function RevenueChart({
  revenueAnalytics,
  chartRange,
  onChartRangeChange,
  loading,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [chartWidth, setChartWidth] = useState(660);
  const chartContainerRef = useRef(null);

  useEffect(() => {
    const chartContainer = chartContainerRef.current;
    if (!chartContainer) return undefined;

    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = Math.round(entry.contentRect.width);
      if (nextWidth > 0) setChartWidth(nextWidth);
    });

    observer.observe(chartContainer);
    return () => observer.disconnect();
  }, []);

  const rangeOptions = [
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "last_3_months", label: "Last 3 Months" },
  ];

  const points = Array.isArray(revenueAnalytics?.points)
    ? revenueAnalytics.points
    : [];

  const totalRangeRevenue = useMemo(
    () => points.reduce((sum, p) => sum + (Number(p.revenue) || 0), 0),
    [points],
  );

  const maxRevenue = useMemo(
    () => Math.max(...points.map((p) => Number(p.revenue) || 0), 0),
    [points],
  );

  const avgRevenue = useMemo(
    () => (points.length > 0 ? totalRangeRevenue / points.length : 0),
    [points, totalRangeRevenue],
  );

  // Minimum ₹10,000 scale (agar data 10k se upar ho to auto-expand hoga)
  const yMax = getNiceMax(maxRevenue, 10000);

  const width = chartWidth;
  const height = 270;
  const pad = { top: 44, right: 12, bottom: 34, left: 50 };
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
      const y = baselineY - Math.min(val / yMax, 1) * plotH;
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
    const maxLabels = Math.max(2, Math.floor(plotW / 62) + 1);
    const labelCount = Math.min(coords.length, maxLabels);
    if (labelCount === coords.length) return coords.map((_, i) => i);

    return Array.from({ length: labelCount }, (_, index) =>
      Math.round((index * (coords.length - 1)) / (labelCount - 1)),
    );
  }, [coords, plotW]);

  const hitWidth = coords.length > 1 ? plotW / (coords.length - 1) : plotW;

  const tooltipX = activePoint
    ? Math.min(Math.max(activePoint.x, pad.left + 58), width - pad.right - 58)
    : 0;
  const tooltipY = activePoint ? Math.max(activePoint.y - 46, 4) : 0;

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] h-full min-h-[390px] flex flex-col">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Revenue Analytics
          </h2>
          {!loading && points.length > 0 && (
            <div className="mt-2 flex flex-nowrap items-center gap-1.5">
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200/60 bg-emerald-50 px-2 py-1 text-[11px] font-semibold tabular-nums text-emerald-700">
                Total: {formatINR(totalRangeRevenue, 0)}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200/70 bg-slate-50 px-2 py-1 text-[11px] font-medium tabular-nums text-slate-600">
                Peak: {formatINR(maxRevenue, 0)}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200/70 bg-slate-50 px-2 py-1 text-[11px] font-medium tabular-nums text-slate-600">
                Avg/Day: {formatINR(avgRevenue, 0)}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60">
          {rangeOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                onChartRangeChange(opt.key);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                chartRange === opt.key
                  ? "bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex-1 bg-slate-50 rounded-xl animate-pulse min-h-[265px]" />
      ) : coords.length === 0 ? (
        <div className="flex-1 border border-dashed border-slate-200 rounded-xl flex items-center justify-center bg-slate-50/60 min-h-[265px]">
          <p className="text-sm text-slate-400">
            No revenue data available for this range.
          </p>
        </div>
      ) : (
        <div
          ref={chartContainerRef}
          className="relative flex min-w-0 w-full flex-1 flex-col justify-center"
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[270px] overflow-visible"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="revenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.34" />
                <stop offset="60%" stopColor="#10b981" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="revenueLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="50%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#0d9488" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines + Y Labels (₹0 to ₹10k) */}
            {yTicks.map((tick, i) => (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={tick.y}
                  x2={width - pad.right}
                  y2={tick.y}
                  stroke={i === 0 ? "#cbd5e1" : "#e2e8f0"}
                  strokeWidth="1"
                  strokeDasharray={i === 0 ? undefined : "4 4"}
                />
                <text
                  x={pad.left - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fill="#475569"
                  fontSize="12"
                  fontWeight="600"
                >
                  {formatCompactINR(tick.value)}
                </text>
              </g>
            ))}

            {/* Area & Smooth Line */}
            {areaPath && <path d={areaPath} fill="url(#revenueAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="url(#revenueLineGrad)"
                strokeWidth="3"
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
                  r={activeIdx === c.idx ? 5 : c.value > 0 ? 3 : 2}
                  className="transition-all"
                  fill={activeIdx === c.idx ? "#ffffff" : c.value > 0 ? "#059669" : "#cbd5e1"}
                  stroke={activeIdx === c.idx ? "#059669" : "none"}
                  strokeWidth={activeIdx === c.idx ? 2.5 : 0}
                />
              ))}

            {/* Vertical Guide + Glowing Dot + Floating Tooltip */}
            {activePoint && (
              <>
                <line
                  x1={activePoint.x}
                  y1={activePoint.y}
                  x2={activePoint.x}
                  y2={baselineY}
                  stroke="#34d399"
                  strokeDasharray="3 3"
                  strokeWidth="1.5"
                />
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r="11"
                  fill="#10b981"
                  fillOpacity="0.18"
                />
                <circle
                  cx={activePoint.x}
                  cy={activePoint.y}
                  r="5.5"
                  fill="#ffffff"
                  stroke="#059669"
                  strokeWidth="3"
                />
                <g transform={`translate(${tooltipX - 54}, ${tooltipY})`}>
                  <rect width="108" height="36" rx="9" fill="#0f172a" />
                  <text
                    x="54"
                    y="15"
                    textAnchor="middle"
                    fill="#cbd5e1"
                    fontSize="10"
                    fontWeight="500"
                  >
                    {activePoint.date}
                  </text>
                  <text
                    x="54"
                    y="28.5"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="12"
                    fontWeight="700"
                  >
                    {formatINR(
                      activePoint.value,
                      activePoint.value % 1 === 0 ? 0 : 2,
                    )}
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
                textAnchor={
                  idx === 0
                    ? "start"
                    : idx === coords.length - 1
                      ? "end"
                      : "middle"
                }
                fill="#475569"
                fontSize="12"
                fontWeight="600"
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
            <p className="text-center text-xs text-slate-400 mt-1">
              Revenue data is zero for the selected range.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 3. TOP PRODUCTS (Ranked Modern Cards)
// ==========================================

function TopProducts({ products, loading, onViewAll }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] h-full min-h-[390px] flex flex-col">
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Top Products</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Best performers by paid sales
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          View All →
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-200" />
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
        <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <p className="text-sm text-slate-400">
            No paid product sales found for the selected period.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-3">
          {products.map((product, index) => (
            <ProductRow key={product.id} product={product} rank={index + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductRow({ product, rank }) {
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
    <div className="group flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/60 border border-slate-100 hover:bg-white hover:border-emerald-200/70 hover:shadow-sm transition-all">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="relative shrink-0">
          {product.image && !imgFailed ? (
            <img
              src={product.image}
              alt={product.name}
              onError={() => setImgFailed(true)}
              className="w-11 h-11 rounded-xl object-cover border border-slate-200/80 bg-white"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-700 font-bold text-sm flex items-center justify-center border border-emerald-200/60">
              {(product.name || "P").charAt(0).toUpperCase()}
            </div>
          )}
          <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {rank}
          </span>
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-800 group-hover:text-emerald-800 truncate transition-colors">
            {product.name}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {formatINR(product.price, Number(product.price) % 1 === 0 ? 0 : 2)}{" "}
            <span className="text-slate-300">•</span>{" "}
            <span className="font-medium text-slate-600">
              {formatNumber(product.total_sold)} sold
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1 shrink-0">
        <span
          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
            isUp
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {isUp ? "↑" : "↓"} {Math.abs(growth)}%
        </span>

        {sparkPath && (
          <svg viewBox="0 0 64 24" className="w-12 h-5 hidden sm:block">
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
// 4. RECENT ORDERS (Sleek Table + Filters)
// ==========================================

function RecentOrders({ orders, loading, onViewAll }) {
  const [exactDate, setExactDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const statuses = useMemo(() => {
    const found = new Set(
      orders
        .map((o) => String(o.payment_status || "").toUpperCase())
        .filter(Boolean),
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
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] h-full min-h-[420px] flex flex-col">
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            Showing {filteredOrders.length} of {orders.length} orders
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          View All →
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/60 mb-5 flex flex-wrap gap-3 items-end justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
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
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              From
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setExactDate("");
              }}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              To
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setExactDate("");
              }}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 cursor-pointer"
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
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            Clear Filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3 flex-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto flex-1 md:block">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] uppercase tracking-wider text-slate-400">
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
                  filteredOrders.map((row, index) => {
                    const style = getOrderStatusStyle(row.payment_status);
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-slate-100 last:border-none hover:bg-slate-50/90 transition-colors"
                      >
                        <td className="py-3.5 pr-2 text-xs text-slate-400 tabular-nums">
                          {row.serial ?? index + 1}
                        </td>
                        <td className="py-3.5 pr-2">
                          <p className="font-semibold text-slate-900">
                            {row.order_number || `#ORD-${row.id}`}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                            {row.date || "—"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-2">
                          <p className="font-medium text-slate-800">
                            {row.customer_name || "Guest"}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                            {row.customer_phone || "N/A"}
                          </p>
                        </td>
                        <td className="py-3.5 pr-2 font-bold text-slate-900 tabular-nums">
                          {formatINR(row.amount)}
                        </td>
                        <td className="py-3.5 pr-2 text-xs font-medium text-slate-600">
                          {row.payment || "—"}
                        </td>
                        <td className="py-3.5 pr-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${style.badge}`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${style.dot}`}
                            />
                            {row.payment_status || "UNKNOWN"}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={onViewAll}
                            title="Open Orders"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:bg-emerald-600 hover:text-white transition-all cursor-pointer"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"
                              />
                              <circle cx="12" cy="12" r="2.5" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-10 text-slate-400 text-sm"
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
              filteredOrders.map((row) => {
                const style = getOrderStatusStyle(row.payment_status);
                return (
                  <article
                    key={row.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-3">
                      <div>
                        <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                          Order
                        </p>
                        <h3 className="mt-0.5 font-semibold text-slate-900">
                          {row.order_number || `#ORD-${row.id}`}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border ${style.badge}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${style.dot}`}
                        />
                        {row.payment_status || "UNKNOWN"}
                      </span>
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                      <div>
                        <dt className="text-xs text-slate-400">Customer</dt>
                        <dd className="mt-0.5 break-words font-medium text-slate-700">
                          {row.customer_name || "Guest"}
                          {row.customer_phone && (
                            <span className="block text-xs font-normal text-slate-400">
                              {row.customer_phone}
                            </span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-400">Payment</dt>
                        <dd className="mt-0.5 text-slate-700">
                          {row.payment || "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-400">Date</dt>
                        <dd className="mt-0.5 text-slate-700 tabular-nums">
                          {row.date || "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-400">Amount</dt>
                        <dd className="mt-0.5 font-bold text-slate-900 tabular-nums">
                          {formatINR(row.amount)}
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })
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
// 5. RECENT GRIEVANCES (Clean Card List)
// ==========================================

function RecentGrievances({ grievances, loading, onViewAll }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] h-full min-h-[420px] flex flex-col">
      <div className="flex justify-between items-center mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Recent Grievances
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Latest customer support tickets
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          View All →
        </button>
      </div>

      {loading ? (
        <div className="flex-1 flex flex-col gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : grievances.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-700">All caught up!</p>
          <p className="text-xs text-slate-400 mt-1">
            No recent grievances to review.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-3">
          {grievances.map((item) => (
            <div
              key={item.id || item.ticket_id}
              className="flex gap-3 items-start justify-between p-3.5 rounded-xl bg-slate-50/60 border border-slate-100 hover:bg-white hover:border-slate-200 hover:shadow-xs transition-all"
            >
              <div className="flex gap-3 items-start min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 font-bold text-sm shrink-0 ring-1 ring-rose-100">
                  !
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-slate-800 truncate">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {[item.ticket_id, item.time_ago]
                      .filter(Boolean)
                      .join(" • ")}
                  </p>
                </div>
              </div>

              {item.status && (
                <span
                  className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getGrievanceStatusBadge(item.status)}`}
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