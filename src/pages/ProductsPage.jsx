// src/pages/ProductsPage.jsx
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FaChevronLeft,
  FaChevronRight,
  FaHeart,
  FaRegHeart,
  FaStar,
} from "react-icons/fa6";
import {
  ProductCatalog,
  getCategories,
  toggleProductLike,
  getProductComments,
} from "../api/inventory";
import ProductSortBar from "./ProductComponents/ProductSortBar";
import PageMeta from "../components/PageMeta";
import { fixMediaUrl } from "../utils/fixMediaUrl";

// ===========================================================================
// DEBOUNCE HOOK (Optimization)
// ===========================================================================
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

// ===========================================================================
// IMAGE URL FORMATTER (Fixes relative & HTTP URLs in FB/IG in-app browsers)
// ===========================================================================
const formatImageUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)) {
    return fixMediaUrl(trimmed);
  }
  if (trimmed.startsWith("http://")) {
    return trimmed.replace("http://", "https://");
  }
  if (trimmed.startsWith("/")) {
    const baseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
    return baseUrl ? `${baseUrl}${trimmed}` : trimmed;
  }
  return trimmed;
};

// ===========================================================================
// SLIDESHOW COMPONENT FOR PRODUCT CARDS
// ===========================================================================
const ImageCarousel = ({ images, alt, onClickView }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const validImages = (Array.isArray(images)
    ? images
    : typeof images === "string" && images.trim() !== ""
      ? [images]
      : []
  )
    .map(formatImageUrl)
    .filter(Boolean);

  if (validImages.length === 0) {
    return (
      <div className="w-full h-full bg-slate-50 flex items-center justify-center text-eatpur-text-light text-sm italic font-serif">
        No Image Available
      </div>
    );
  }

  if (validImages.length === 1) {
    return (
      <img
        src={validImages[0]}
        alt={alt}
        className="w-full h-full object-contain drop-shadow-md transition-transform duration-500 group-hover:scale-105"
        loading="eager"
      />
    );
  }

  const next = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % validImages.length);
  };

  const prev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex(
      (prev) => (prev - 1 + validImages.length) % validImages.length,
    );
  };

  return (
    <div className="relative w-full h-full group/carousel flex items-center justify-center">
      <img
        src={validImages[currentIndex]}
        alt={`${alt} - View ${currentIndex + 1}`}
        className="w-full h-full object-contain drop-shadow-md transition-transform duration-500 group-hover:scale-105"
        loading="eager"
      />

      {/* Navigation Arrows */}
      <button
        onClick={prev}
        className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 shadow-md text-eatpur-dark flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-all hover:bg-eatpur-green-dark hover:text-white hover:scale-110 z-20"
        aria-label="Previous image"
      >
        <FaChevronLeft size={12} className="-ml-0.5" />
      </button>
      <button
        onClick={next}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 shadow-md text-eatpur-dark flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-all hover:bg-eatpur-green-dark hover:text-white hover:scale-110 z-20"
        aria-label="Next image"
      >
        <FaChevronRight size={12} className="-mr-0.5" />
      </button>

      {/* Pagination Dots */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
        {validImages.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === currentIndex ? "w-5 bg-eatpur-green-dark shadow-sm" : "w-1.5 bg-black/20 hover:bg-black/40"}`}
          />
        ))}
      </div>
    </div>
  );
};

// ===========================================================================
// MAIN PAGE COMPONENT
// ===========================================================================
export default function ProductsPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Check if the app is running on a deployed server (not localhost)
  const isDeployedServer =
    import.meta.env.PROD &&
    !["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, []);

  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter & Sort State
  const [filters, setFilters] = useState({
    q: "",
    category: "",
    size: "",
    min_price: "",
    max_price: "",
    min_weight: "",
    max_weight: "",
  });
  const [sort, setSort] = useState("");

  // Store product ratings in a dictionary to avoid re-fetching
  const [productRatings, setProductRatings] = useState({});

  // Sidebar state (auto-collapse on mobile)
  const [isFilterOpen, setIsFilterOpen] = useState(true);

  useEffect(() => {
    const handleResize = () => setIsFilterOpen(false);
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const debouncedFilters = useDebounce(filters, 500);

  // Fetch categories
  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await getCategories();
        const data = res.data || res.results || res;
        setCategories(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load categories", err);
      }
    };
    fetchCats();
  }, []);

  // Fetch products
  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const params = { ...debouncedFilters, sort };
        const res = await ProductCatalog(params);
        setProducts(res.results || res.data || res);
      } catch (err) {
        console.error("Failed to fetch catalog", err);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, [debouncedFilters, sort]);

  // Fetch product ratings for products that do not have them yet
  useEffect(() => {
    if (products.length === 0) return;

    let isCurrent = true;
    const productsWithoutRating = products.filter(
      (product) =>
        product.average_rating == null &&
        product.avg_rating == null &&
        product.rating_average == null &&
        product.rating == null,
    );

    const loadProductRatings = async () => {
      const ratings = await Promise.all(
        productsWithoutRating.map(async (product) => {
          try {
            const response = await getProductComments(product.pid);
            const productReviews = Array.isArray(response) ? response : [];
            const validRatings = productReviews
              .map((review) => Number(review.rating))
              .filter(
                (rating) =>
                  Number.isFinite(rating) && rating >= 1 && rating <= 5,
              );

            if (validRatings.length === 0) return null;

            const average =
              validRatings.reduce((sum, rating) => sum + rating, 0) /
              validRatings.length;
            return [
              product.pid,
              {
                average,
                count: validRatings.length,
              },
            ];
          } catch (error) {
            console.error(`Failed to load rating for ${product.pid}`, error);
            return null;
          }
        }),
      );

      if (isCurrent) {
        setProductRatings((previous) => ({
          ...previous,
          ...Object.fromEntries(ratings.filter(Boolean)),
        }));
      }
    };

    loadProductRatings();
    return () => {
      isCurrent = false;
    };
  }, [products]);

  // Handle product like toggle
  const handleToggleLike = async (e, product, index) => {
    e.stopPropagation();
    try {
      const res = await toggleProductLike(product.pid);
      const updatedProducts = [...products];
      updatedProducts[index] = {
        ...updatedProducts[index],
        total_likes: res.total_likes,
        is_liked: res.liked,
      };
      setProducts(updatedProducts);
    } catch (err) {
      console.error("Failed to toggle like", err);
    }
  };

  // Open product details as a route-based modal
  const handleProductClick = (product) => {
    // Keep existing out-of-stock restriction
    if (isDeployedServer && Number(product.quantity) === 0) {
      return;
    }

    navigate(`/products/${product.id}`, {
      state: {
        backgroundLocation: location,
      },
    });
  };

  // Health score calculator
  const calculateHealthScore = (product) => {
    if (!product || (!product.protein && !product.fibre)) return 85;
    const score =
      100 -
      Number(product.calories || 0) / 10 +
      Number(product.protein || 0) * 2 +
      Number(product.fibre || 0) * 3 -
      Number(product.fats || 0);
    return Math.min(100, Math.max(50, Math.round(score)));
  };

  // Get product rating (0-5 scale)
  const getProductRating = (product) => {
    const rating = Number(
      productRatings[product?.pid]?.average ??
        product?.average_rating ??
        product?.avg_rating ??
        product?.rating_average ??
        product?.rating ??
        0,
    );
    return Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0;
  };

  return (
    <div className="w-full min-h-screen pb-32 relative z-0 font-sans text-eatpur-dark bg-eatpur-white-warm overflow-x-hidden">
      <PageMeta
        title="Shop Millet Noodles, Pasta & Flour | EatPur Naturals"
        description="Shop EatPur's pure millet noodles, pasta, flour and healthy pantry staples. Explore nutritious, preservative-free foods delivered across India."
      />
      {/* Hero Banner */}
      <section className="pt-20 pb-16 px-4 md:px-8 relative flex flex-col items-center justify-center text-center">
        <div className="absolute inset-0 bg-gradient-to-b from-eatpur-green-light/20 to-transparent pointer-events-none -z-10" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <img
            src="/icons/flourish-top.png"
            alt=""
            className="h-6 mx-auto mb-4 opacity-50"
            onError={(e) => (e.target.style.display = "none")}
          />
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-serif text-[#2E2410] mb-6 leading-tight tracking-tight">
            Our Pantry
          </h1>
          <p className="text-lg md:text-xl lg:text-2xl font-serif italic text-eatpur-text max-w-2xl mx-auto">
            Pure, normalized nutrition. Filtered precisely to your needs.
          </p>
        </motion.div>
      </section>

      {/* Main Layout - Full Width Spanning */}
      <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8 items-start">
        {/* Right Area: Sort Bar & Fluid Grid */}
        <motion.div layout className="flex-1 min-w-0 flex flex-col gap-6">
          {/* Top Sort Bar - Spans full remaining width */}
          <div className="sticky top-24 z-40 w-full shadow-sm rounded-xl">
            <ProductSortBar
              sort={sort}
              setSort={setSort}
              totalCount={products.length}
            />
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                <div
                  key={i}
                  className="animate-pulse bg-white h-[420px] rounded-2xl border border-eatpur-gray-light shadow-sm"
                ></div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-2xl border border-eatpur-gray-light shadow-sm w-full">
              <h3 className="font-display text-2xl text-eatpur-dark mb-3">
                No Products Found
              </h3>
              <p className="text-eatpur-text-light font-serif italic text-lg">
                Try adjusting your filters or search terms.
              </p>
              <button
                onClick={() =>
                  setFilters({
                    q: "",
                    category: "",
                    size: "",
                    min_price: "",
                    max_price: "",
                    min_weight: "",
                    max_weight: "",
                  })
                }
                className="mt-6 px-6 py-2 bg-eatpur-green-dark text-white rounded-full font-medium hover:bg-eatpur-dark transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6"
            >
              <AnimatePresence>
                {products.map((product, i) => {
                  const healthScore = calculateHealthScore(product);
                  // Use cached product rating if available, otherwise fall back to product properties
                  const productRating = getProductRating(product);
                  const reviewCount = Number(
                    productRatings[product.pid]?.count ??
                      product.review_count ??
                      product.total_reviews ??
                      product.ratings_count ??
                      0,
                  );
                  const isOutOfStock =
                    isDeployedServer && Number(product.quantity) === 0;
                  const discountPct = Number(product.discount_percentage || 0);

                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.4, delay: i * 0.05 }}
                      key={product.id}
                      onClick={() => handleProductClick(product)}
                      className="vintage-card overflow-hidden flex flex-col group relative bg-white transition-all duration-300 hover:shadow-xl hover:-translate-y-1 rounded-2xl border border-eatpur-border cursor-pointer"
                    >
                      {/* Out of Stock Badge */}
                      {isOutOfStock && (
                        <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/35 pointer-events-none">
                          <span className="rounded-full bg-rose-700 px-4 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-lg">
                            Out of Stock
                          </span>
                        </div>
                      )}

                      {/* Top Badges & Like Button */}
                      <div className="absolute top-4 left-4 right-4 z-30 flex justify-between items-start pointer-events-none">
                        {/* Discount Tag */}
                        <div>
                          {discountPct > 0 && (
                            <span className="bg-rose-600 text-white font-sans text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full shadow-md inline-block">
                              {discountPct}% OFF
                            </span>
                          )}
                        </div>

                        {/* Like Button */}
                        <button
                          onClick={(e) => handleToggleLike(e, product, i)}
                          className="pointer-events-auto w-10 h-10 bg-white/90 backdrop-blur rounded-full shadow-md flex items-center justify-center hover:scale-110 transition-transform group/like relative border border-slate-100"
                        >
                          {product.is_liked ? (
                            <FaHeart className="text-rose-500" size={16} />
                          ) : (
                            <FaRegHeart
                              className="text-eatpur-text-light group-hover/like:text-rose-400"
                              size={16}
                            />
                          )}
                          {/* Like Counter Badge */}
                          {(product.total_likes || 0) > 0 && (
                            <span className="absolute -bottom-1 -right-1 bg-eatpur-dark text-white text-[9px] font-bold w-[18px] h-[18px] rounded-full flex items-center justify-center shadow-sm">
                              {product.total_likes}
                            </span>
                          )}
                        </button>
                      </div>

                      {/* Image Area with Slideshow (apply blur and grayscale when out of stock) */}
                      <div
                        className={`h-64 relative bg-[#FAFCFA] p-6 flex justify-center items-center overflow-hidden border-b border-eatpur-gray-light/50 ${isOutOfStock ? "blur-[1px] grayscale-[30%]" : ""}`}
                      >
                        <ImageCarousel
                          images={product.cover_image}
                          alt={product.name}
                        />
                      </div>

                      {/* Content Area */}
                      <div className="p-5 flex flex-col flex-1 bg-white">
                        {/* Meta info */}
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] text-eatpur-green-dark font-bold uppercase tracking-wider bg-eatpur-green-light/20 px-2.5 py-1 rounded">
                            {product.category_name}
                          </span>
                          <span className="text-[11px] text-eatpur-text-light font-mono font-medium bg-slate-50 border border-slate-100 px-2 py-0.5 rounded">
                            {product.size_name} ({product.weight}
                            {product.unit})
                          </span>
                        </div>

                        {/* Title */}
                        <h3 className="text-xl font-serif font-bold text-eatpur-dark mb-2 leading-tight min-h-[3rem] group-hover:text-eatpur-green-dark transition-colors">
                          {product.name}
                        </h3>

                        {/* Health Score Meter */}
                        <div className="mt-2 mb-1 w-full bg-eatpur-yellow-light/30 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-eatpur-green-light to-eatpur-green-dark rounded-full"
                            style={{ width: `${healthScore}%` }}
                          ></div>
                        </div>
                        <div className="text-[11px] text-eatpur-text flex justify-between mb-6">
                          <span className="font-semibold text-eatpur-green-dark">
                            Eatpur Health Score
                          </span>
                          <span className="font-bold">{healthScore}/100</span>
                        </div>

                        {/* Product Rating */}
                        <div className="flex flex-col items-center justify-center gap-1 mb-4 min-h-12 text-center">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              productRating > 0
                                ? "text-eatpur-green-dark"
                                : "text-eatpur-text-light"
                            }`}
                          >
                            {productRating > 0 ? "Rate Us" : "No Rating Yet"}
                          </span>
                          <div
                            className="flex items-center justify-center gap-0.5"
                            aria-label={`${productRating.toFixed(1)} out of 5 stars`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <FaStar
                                key={star}
                                size={13}
                                className={
                                  star <= Math.round(productRating)
                                    ? "text-amber-400"
                                    : "text-slate-200"
                                }
                              />
                            ))}
                          </div>
                          {productRating > 0 ? (
                            <span className="text-xs font-bold text-eatpur-dark">
                              {productRating.toFixed(1)}
                              {reviewCount > 0 && (
                                <span className="font-normal text-eatpur-text-light">
                                  {` (${reviewCount})`}
                                </span>
                              )}
                            </span>
                          ) : null}
                        </div>

                        {/* Price Footer */}
                        <div className="mt-auto flex items-end justify-between pt-4">
                          <div className="flex flex-col">
                            {Number(product.fixed_price) >
                              Number(product.discounted_price) && (
                              <div className="flex items-start mb-0.5">
                                <span className="relative text-sm font-sans text-eatpur-text-light font-medium">
                                  ₹{product.fixed_price}
                                  <span className="absolute top-1/2 left-[-10%] w-[120%] h-[1.5px] bg-rose-500/80 -rotate-[12deg]"></span>
                                </span>
                              </div>
                            )}
                            <span className="text-2xl font-bold text-eatpur-dark tracking-tight">
                              ₹{product.discounted_price}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}