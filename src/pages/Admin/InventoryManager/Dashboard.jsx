// src/pages/Dashboard/InventoryManagerDashboard.jsx
import React from "react";
import PageMeta from "../../../components/PageMeta";
import adminDashboardBackground from "../../../assets/Admin Dashboard Background.png";
export default function InventoryManagerDashboard() {
  return (
    <div
      className="min-h-screen bg-cover bg-center bg-fixed bg-no-repeat pt-32 text-center font-display text-3xl text-eatpur-dark"
      style={{ backgroundImage: `url("${adminDashboardBackground}")` }}
    >
      <PageMeta
        title="Inventory Dashboard | EatPur Naturals"
        description="Review inventory and stock tracking information in the EatPur Naturals dashboard."
        noIndex
      />
      <div className="mx-auto w-fit rounded-2xl border border-white/70 bg-white/80 px-8 py-6 shadow-lg backdrop-blur-sm">
        Inventory &amp; Stock Tracking Dashboard
      </div>
    </div>
  );
}
