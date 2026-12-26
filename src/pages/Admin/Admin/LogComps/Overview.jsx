
import React, { useState, useEffect } from "react";
import { getLogisticsOverview } from "../../../../api/logistics";
import {
  FaTruckFast,
  FaCheck,
  FaRoute,
  FaArrowRotateLeft,
  FaTriangleExclamation,
  FaChartLine,
  FaBoxOpen,
  FaLocationDot,
} from "react-icons/fa6";

export default function Overview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setLoading(true);
        const res = await getLogisticsOverview();
        setData(res.data || res);
      } catch (err) {
        console.error(err);
        setError("Unable to load Ekart logistics metrics.");
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  const total = Number(data?.total_shipped ?? 0);

  const percentage = (value) =>
    total > 0
      ? Math.min((Number(value) / total) * 100, 100)
      : 0;

  const kpis = [
    {
      title: "Total Shipped",
      value: total,
      icon: FaBoxOpen,
      color: "#0066ff",
      light: "#e8f1ff",
      wave: "#bdd7ff",
      progress: total > 0 ? 100 : 0,
    },
    {
      title: "Delivered",
      value: data?.delivered ?? 0,
      icon: FaCheck,
      color: "#00b66a",
      light: "#e5faf1",
      wave: "#a8efd0",
      progress: percentage(data?.delivered),
    },
    {
      title: "In Transit",
      value: data?.in_transit ?? 0,
      icon: FaTruckFast,
      color: "#f79300",
      light: "#fff5e5",
      wave: "#ffdfac",
      progress: percentage(data?.in_transit),
    },
    {
      title: "RTOs (Returned)",
      value: data?.rtos ?? 0,
      icon: FaArrowRotateLeft,
      color: "#9333ea",
      light: "#f5edff",
      wave: "#dec4ff",
      progress: percentage(data?.rtos),
    },
    {
      title: "Pending NDRs",
      value: data?.pending_ndrs ?? 0,
      icon: FaTriangleExclamation,
      color: "#ef2347",
      light: "#fff0f3",
      wave: "#ffc1cd",
      progress: percentage(data?.pending_ndrs),
    },
    {
      title: "Success Rate",
      value: `${Number(data?.success_rate ?? 0).toFixed(2)}%`,
      icon: FaChartLine,
      color: "#00ad72",
      light: "#e5faf3",
      wave: "#a4efd9",
      progress: Math.min(
        Math.max(Number(data?.success_rate ?? 0), 0),
        100
      ),
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-44 rounded-3xl bg-blue-100"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 bg-red-50 text-red-600 rounded-2xl border border-red-200">
        {error}
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-[30px] border border-blue-100 bg-gradient-to-br from-[#f4f8ff] via-white to-[#e8f0ff] p-5 md:p-8 shadow-[0_12px_45px_rgba(30,80,160,0.10)]">

      {/* HEADER */}
      <div className="relative flex flex-wrap items-center justify-between gap-5 mb-8">

        <div className="flex items-center gap-4 md:gap-6">

          <div className="flex h-16 w-16 md:h-20 md:w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0084ff] to-[#0049df] text-white shadow-lg shadow-blue-200">
            <FaTruckFast size={36} />
          </div>

          <div className="border-l-2 border-blue-300 pl-4 md:pl-6">
            <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight text-[#10234b]">
              Logistics Overview
            </h2>

            <p className="mt-2 text-sm md:text-base font-medium text-slate-500">
              Real-time fulfillment metrics synced with Ekart Logistics.
            </p>

            <div className="mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-blue-600 to-cyan-400" />
          </div>

        </div>

        {/* EKART BRAND */}
        <div className="hidden md:flex items-center gap-3 rounded-2xl bg-white/80 px-5 py-3 border border-blue-100 shadow-sm">
          <FaLocationDot className="text-blue-600" size={25} />
          <div>
            <p className="text-2xl font-black tracking-tight text-blue-600">
              Ekart
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Logistics
            </p>
          </div>
        </div>

      </div>

      {/* KPI CARDS */}
      <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

        {kpis.map((kpi) => {
          const Icon = kpi.icon;

          return (
            <div
              key={kpi.title}
              className="group relative overflow-hidden rounded-[24px] border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              style={{
                background: `linear-gradient(135deg, #ffffff 0%, ${kpi.light} 100%)`,
                borderColor: kpi.wave,
                boxShadow: `0 5px 18px ${kpi.color}15`,
              }}
            >

              {/* DECORATIVE WAVE */}
              <svg
                className="absolute bottom-0 left-0 w-full h-24 pointer-events-none"
                viewBox="0 0 400 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 90 C110 115 180 45 265 40 C325 35 365 45 400 20 L400 100 L0 100 Z"
                  fill={kpi.wave}
                  opacity="0.45"
                />
                <path
                  d="M0 100 C120 120 210 75 290 55 C345 40 375 50 400 45 L400 100 Z"
                  fill={kpi.wave}
                  opacity="0.65"
                />
              </svg>

              {/* CARD CONTENT */}
              <div className="relative z-10 flex items-center gap-5">

                {/* ICON */}
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-300 group-hover:scale-110"
                  style={{
                    background: `linear-gradient(135deg, ${kpi.color}, ${kpi.color}cc)`,
                    boxShadow: `0 8px 20px ${kpi.color}35`,
                  }}
                >
                  <Icon size={29} />
                </div>

                {/* TITLE AND VALUE */}
                <div className="min-w-0">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
                    {kpi.title}
                  </h3>

                  <p className="mt-1 text-4xl md:text-[42px] font-extrabold tracking-tight text-[#10234b]">
                    {kpi.value}
                  </p>
                </div>

              </div>

              {/* PROGRESS BAR */}
              <div className="relative z-10 mt-6 h-2 overflow-hidden rounded-full bg-white/70">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${kpi.progress}%`,
                    background: `linear-gradient(90deg, ${kpi.color}, ${kpi.color}bb)`,
                  }}
                />
              </div>

            </div>
          );
        })}

      </div>
    </section>
  );
}
