import React, { Suspense, lazy, useEffect, useState } from "react";
import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import MainLayout from "./layout/MainLayout";
import HomePage from "./pages/HomePage";
import PageMeta from "./components/PageMeta";
import { getMe } from "./api/authApi";

// Lazy-loaded pages 
const BlogsPage = lazy(() => import("./pages/Blog/BlogsPage"));
const BlogWriter = lazy(() => import("./pages/Blog/BlogWriter"));
const PreviewBlog = lazy(() => import("./pages/Blog/PreviewBlog"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const ForFarmersPage = lazy(() => import("./pages/ForFarmersPage"));
const FarmerPopLogo = lazy(() => import("./pages/FarmerPopLogo"));
const ProductsPage = lazy(() => import("./pages/ProductsPage"));
const ProductDetailsPage = lazy(() => import("./pages/ProductDetailsPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const EatpurSurveyPage = lazy(
  () => import("./pages/MilletSurvey/EatpurSurveyPage"),
);
const NewsPage = lazy(() => import("./pages/News/NewsPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const Dashboard = lazy(() => import("./pages/User/Dashboard"));
const AdminDashboard = lazy(() => import("./pages/Admin/Admin/Dashboard"));
const FeedbackForm = lazy(
  () => import("./pages/MilletFeedback/FeedbackForm"),
);
const StaffDashboard = lazy(() => import("./pages/Admin/Staff/Dashboard"));
const InventoryManagerDashboard = lazy(
  () => import("./pages/Admin/InventoryManager/Dashboard"),
);

function AdminRoute({ children }) {
  const location = useLocation();
  const token = localStorage.getItem("access");
  const [access, setAccess] = useState(() =>
    token ? "checking" : "unauthenticated",
  );

  useEffect(() => {
    let isCurrent = true;

    if (!token) {
      return () => {
        isCurrent = false;
      };
    }

    const verifyAdmin = async () => {
      try {
        const profile = await getMe();
        const user =
          profile?.user || profile?.data?.user || profile?.data || profile;
        const roleName =
          user?.role_name ?? user?.role?.role_name ?? user?.role;

        if (isCurrent) {
          setAccess(
            typeof roleName === "string" &&
              roleName.trim().toUpperCase() === "ADMIN"
              ? "allowed"
              : "forbidden",
          );
        }
      } catch {
        if (isCurrent) setAccess("forbidden");
      }
    };

    verifyAdmin();

    return () => {
      isCurrent = false;
    };
  }, [token]);

  if (access === "checking") {
    return <div className="p-8 text-center">Verifying admin access...</div>;
  }

  if (access === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (access !== "allowed") {
    return <Navigate to="/" replace />;
  }

  return children;
}

const RecipesPage = () => (
  <>
    <PageMeta
      title="Millet Recipes | EatPur Naturals"
      description="Explore wholesome recipe ideas featuring millet and discover new ways to enjoy nutritious food with EatPur Naturals."
    />
    <div className="pt-32 text-center text-eatpur-yellow">Recipes Page</div>
  </>
);

const RecipeDetailPage = () => (
  <>
    <PageMeta
      title="Millet Recipe | EatPur Naturals"
      description="Discover ingredients and inspiration for a wholesome millet recipe from EatPur Naturals."
    />
    <div className="pt-32 text-center text-eatpur-yellow">
      Recipe Detail Page
    </div>
  </>
);

const PublishRecipePage = () => (
  <>
    <PageMeta
      title="Share a Recipe | EatPur Naturals"
      description="Share your favorite wholesome recipe with the EatPur Naturals community."
      noIndex
    />
    <div className="pt-32 text-center text-eatpur-yellow">
      Publish Recipe Page
    </div>
  </>
);

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F4F8F2]">
          <div className="w-8 h-8 border-4 border-emerald-200 border-t-[#6B8E23] rounded-full animate-spin" />
        </div>
      }
    >
      <Routes>
        <Route element={<MainLayout />}>
          {/* Core Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailsPage />} />
          <Route path="/products/checkout" element={<CheckoutPage />} />
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/recipes/new" element={<PublishRecipePage />} />
          <Route path="/recipes/:id" element={<RecipeDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route
            path="/for-farmers"
            element={
              <>
                <ForFarmersPage />
                <FarmerPopLogo formRoute="/for-farmers" />
              </>
            }
          />

          {/* Existing Blogs functionally untouched */}
          <Route path="/blogs" element={<BlogsPage />} />
          <Route path="/blogs/:id" element={<PreviewBlog />} />

          {/* Authoring tools */}
          <Route path="/write-blog" element={<BlogWriter />} />
          <Route path="/preview-blog" element={<PreviewBlog />} />
          <Route path="/preview-blog/:id" element={<PreviewBlog />} />

          {/* News Page Route */}
          <Route path="/news" element={<NewsPage />} />

          {/* Login */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<LoginPage />} />

          {/* Role-Specific Dashboard Routes */}
          <Route path="/user/dashboard" element={<Dashboard />} />

          {/* Admin Dashboard Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/dashboard/:tab"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/dashboard/:tab/:subTab"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/dashboard/:tab/:subTab/*"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/dashbaord"
            element={
              <AdminRoute>
                <Navigate to="/admin/dashboard" replace />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/dashbaord/*"
            element={
              <AdminRoute>
                <Navigate to="/admin/dashboard" replace />
              </AdminRoute>
            }
          />
          <Route path="/staff/dashboard" element={<StaffDashboard />} />
          <Route
            path="/inventory/dashboard"
            element={<InventoryManagerDashboard />}
          />
        </Route>

        {/* Feedback & Survey */}
        <Route path="/feedback" element={<FeedbackForm />} />
        <Route path="/survey" element={<EatpurSurveyPage />} />
      </Routes>
    </Suspense>
  );
}