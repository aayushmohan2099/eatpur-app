//src\pages\ProductDetailsPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useParams, useNavigate, useLocation } from "react-router-dom";

import { FaArrowLeft, FaStar, FaXmark } from "react-icons/fa6";

import {
  ProductCatalog,
  getProductComments,
  createProductComment,
} from "../api/inventory";

import CartButton from "../components/ui/CartButton";
import { useCart } from "../context/CartContext";
import PageMeta from "../components/PageMeta";
import { trackAddToCart } from "../utils/metaPixel";
import { fixMediaUrl } from "../utils/fixMediaUrl";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { dispatch } = useCart();

  const isModal = Boolean(location.state?.backgroundLocation);

  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);

  const [activeTab, setActiveTab] = useState("nutrition");
  const [activeImage, setActiveImage] = useState(0);

  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const [reviewForm, setReviewForm] = useState({
    rating: 0,
    content: "",
    images: [],
  });

  const [submittingReview, setSubmittingReview] = useState(false);

  // Renders content in document.body when in modal mode, so the navbar and
  // floating popups (like Farmer Connect) can never appear above the modal.
  const wrapInPortal = (node) => {
    const content = (
      <>
        <PageMeta
          title={
            product
              ? `${product.name} | EatPur Naturals`
              : "Millet Product Details | EatPur Naturals"
          }
          description={
            product?.description ||
            "Explore product details, ingredients and nutrition for EatPur Naturals' wholesome millet foods."
          }
        />
        {node}
      </>
    );

    return isModal ? createPortal(content, document.body) : content;
  };

  // Close modal or return to Products page.
  const handleClose = useCallback(() => {
    if (isModal) {
      navigate(-1);
    } else {
      navigate("/products");
    }
  }, [isModal, navigate]);

  // Fetch product using route ID.
  useEffect(() => {
    let isMounted = true;

    const fetchProduct = async () => {
      setLoadingProduct(true);
      setProduct(null);

      try {
        const response = await ProductCatalog({});

        const productList =
          response?.results ||
          response?.data?.results ||
          response?.data ||
          response ||
          [];

        const foundProduct = Array.isArray(productList)
          ? productList.find((item) => Number(item.id) === Number(id))
          : null;

        if (isMounted) {
          setProduct(foundProduct || null);
        }
      } catch (error) {
        console.error("Failed to load product details:", error);

        if (isMounted) {
          setProduct(null);
        }
      } finally {
        if (isMounted) {
          setLoadingProduct(false);
        }
      }
    };

    fetchProduct();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Reset state when a different product is opened.
  useEffect(() => {
    setActiveTab("nutrition");
    setActiveImage(0);
    setReviews([]);

    setReviewForm({
      rating: 0,
      content: "",
      images: [],
    });
  }, [id]);

  // Escape key closes modal.
  useEffect(() => {
    if (!isModal) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isModal, handleClose]);

  // Lock background page scroll while the modal is open.
  useEffect(() => {
    if (!isModal) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isModal]);

  // Fetch product reviews.
  const fetchReviews = async () => {
    if (!product?.pid) return;

    setLoadingReviews(true);

    try {
      const data = await getProductComments(product.pid);

      setReviews(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load product reviews:", err);
      setReviews([]);
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    if (activeTab === "reviews" && product?.pid) {
      fetchReviews();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, product?.pid]);

  // Review image selection.
  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length > 3) {
      alert("Maximum 3 images allowed per review.");
      e.target.value = "";
      return;
    }

    setReviewForm((previous) => ({
      ...previous,
      images: files,
    }));
  };

  // Submit review.
  const handleReviewSubmit = async (e) => {
    e.preventDefault();

    if (!localStorage.getItem("access")) {
      navigate("/login", { state: { returnTo: location.pathname } });
      return;
    }

    if (reviewForm.rating === 0) {
      alert("Please select a star rating before submitting.");
      return;
    }

    if (!reviewForm.content.trim()) return;

    setSubmittingReview(true);

    const formData = new FormData();

    formData.append("rating", reviewForm.rating);
    formData.append("content", reviewForm.content);

    reviewForm.images.forEach((file) => {
      formData.append("images", file);
    });

    try {
      await createProductComment(product.pid, formData);

      setReviewForm({
        rating: 0,
        content: "",
        images: [],
      });

      e.target.reset();

      await fetchReviews();
    } catch (err) {
      alert(err.message || "Failed to submit review. Are you logged in?");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Product loading.
  if (loadingProduct) {
    return wrapInPortal(
      <div
        className={`flex items-center justify-center bg-eatpur-white-warm ${
          isModal ? "fixed inset-0 z-[9998]" : "min-h-screen"
        }`}
      >
        <p className="text-eatpur-green-dark font-semibold">
          Loading product details...
        </p>
      </div>,
    );
  }

  if (!product) {
    return wrapInPortal(
      <div
        className={`flex flex-col items-center justify-center gap-4 bg-eatpur-white-warm ${
          isModal ? "fixed inset-0 z-[9998]" : "min-h-screen"
        }`}
      >
        <h2 className="text-2xl font-bold text-eatpur-dark">
          Product Not Found
        </h2>

        <button
          onClick={handleClose}
          className="px-5 py-2 rounded-full bg-eatpur-green-dark text-white"
        >
          Back to Products
        </button>
      </div>,
    );
  }

  // Normalize image URLs to strict HTTPS so Facebook/Instagram mobile WebViews
  // do not block HTTP mixed-content or raw IP image URLs.
  const normalizeImageUrl = (raw) => {
    const value = typeof raw === "string" ? raw : raw?.image || raw?.url || "";
    const trimmed = value.trim();
    if (!trimmed) return "";
    if (["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)) {
      return fixMediaUrl(trimmed);
    }

    return trimmed
      .replace(/^https?:\/\/66\.116\.207\.88(?::\d+)?/i, "https://eatpur.in")
      .replace(/^http:\/\/(www\.)?eatpur\.in/i, "https://eatpur.in")
      .replace(/^\/\//, "https://")
      .replace(/^\//, "https://eatpur.in/")
      .replace(/^http:\/\//i, "https://")
      .replace(/\s+/g, "%20");
  };

  // Product images.
  const rawImages = Array.isArray(product.cover_image)
    ? product.cover_image
    : typeof product.cover_image === "string" && product.cover_image.trim()
      ? [product.cover_image]
      : Array.isArray(product.media)
        ? product.media
        : [];

  const images = rawImages.map(normalizeImageUrl).filter(Boolean);

  const productUrl = `https://eatpur.in/products/${product.id}`;
  const productPrice = Number(product.discounted_price);
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    sku: product.pid || String(product.id),
    image: images,
    brand: {
      "@type": "Brand",
      name: "EatPur Naturals",
    },
    ...(Number.isFinite(productPrice) && productPrice > 0
      ? {
          offers: {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: "INR",
            price: productPrice.toFixed(2),
            availability:
              String(product.status_name || "")
                .toUpperCase()
                .includes("OUT_OF_STOCK") || Number(product.quantity) <= 0
                ? "https://schema.org/OutOfStock"
                : "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        }
      : {}),
    url: productUrl,
  };

  const tabs = ["nutrition", "ingredients", "instructions to cook", "reviews"];

  // Product details content.
  const detailsContent = (
    <>
      <style>{`
      /* LARGE DESKTOP */
      @media (min-width: 1400px) {
        .product-details-grid {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        }

        .product-gallery {
          padding: 2rem !important;
        }

        .product-info-section {
          padding: 2.5rem !important;
        }
      }
      /* MOBILE SCROLL FIX */
@media (max-width: 900px) {
  /* Allow modal content to scroll vertically */
  .product-details-scroll {
    height: 100% !important;
    overflow-x: hidden !important;
    overflow-y: auto !important;
    -webkit-overflow-scrolling: touch;
  }

  /* Allow grid to expand according to its content */
  .product-details-grid {
    height: auto !important;
    min-height: 100% !important;
    grid-template-rows: auto auto 1fr;
    align-items: start;
  }

  /* Do not force image gallery to occupy full modal height */
  .product-gallery {
    height: auto !important;
    min-height: 0 !important;
  }

  /* Allow product information to expand */
  .product-info-section {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
  }

  /* Let product information content display naturally */
  .product-info-section > div:first-child {
    overflow: visible !important;
  }
}
      /* LAPTOP */
      @media (max-width: 1200px) {
        .product-gallery {
          padding: 1.25rem !important;
        }

        .product-info-section {
          padding: 1.5rem !important;
        }
      }

      /* TABLET / SMALL LAPTOP */
      @media (max-width: 1024px) {
        .product-info-section {
          padding: 1.25rem !important;
        }

        .product-info-section h1 {
          font-size: 1.8rem;
        }
      }

      /* TABLET */
      @media (max-width: 900px) {
        .product-details-grid {
          grid-template-columns: minmax(0, 1fr);
          grid-template-areas:
            "image"
            "cart"
            "info";
        }

        .product-gallery {
          grid-area: image;
        }

        .mobile-cart-section {
          grid-area: cart;
          display: block;
          padding: 14px 20px;
          background: white;
        }

        .product-info-section {
          grid-area: info;
        }

        .desktop-cart-section {
          display: none;
        }
      }

      /* MOBILE */
     @media (max-width: 600px) {
  .product-details-grid {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) !important;
    grid-template-rows: auto auto auto !important;
    grid-template-areas:
      "image"
      "cart"
      "info";
    align-items: start;
    height: auto !important;
  }

  .product-gallery {
    grid-area: image;
    min-height: 0;
    padding: 0.75rem !important;
  }

  .product-gallery > div:first-child {
    height: 260px !important;
    min-height: 0;
  }

  .mobile-cart-section {
    grid-area: cart;
    display: block !important;
    position: relative !important;
    top: auto !important;
    z-index: 1;
    padding: 12px 15px;
    background: white;
    border: none !important;
    box-shadow: none !important;
  }

  .desktop-cart-section {
    display: none !important;
  }

  .product-info-section {
    grid-area: info;
    padding: 1rem !important;
    min-width: 0;
    min-height: 0;
  }

  .product-info-section h1 {
    font-size: 1.6rem;
  }

  .product-info-section .text-4xl {
    font-size: 1.8rem;
  }
}

      /* SMALL MOBILE */
      @media (max-width: 390px) {
       .product-gallery > div:first-child {
  height: 220px !important;
}


        .product-gallery {
          padding: 0.5rem !important;
        }

        .mobile-cart-section {
  padding: 10px;
  position: relative !important;
}

        .product-info-section {
          padding: 0.85rem !important;
        }

        .product-info-section h1 {
          font-size: 1.4rem;
        }

        .product-info-section .text-4xl {
          font-size: 1.6rem;
        }
      }

      /* DESKTOP */
      @media (min-width: 901px) {
        .mobile-cart-section {
          display: none;
        }

        .desktop-cart-section {
          display: block;
        }
      }
    `}</style>

      <PageMeta
        title={`${product.name} | EatPur Naturals`}
        description={
          product.description ||
          "Explore product details, ingredients and nutrition for EatPur Naturals' wholesome millet foods."
        }
        schema={productSchema}
      />
      {/* Header - only shown in full-page mode */}
      {!isModal && (
        <div className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-3 bg-white/95 backdrop-blur border-b border-eatpur-gray-light">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-2 text-sm font-semibold text-eatpur-green-dark hover:text-eatpur-dark transition-colors"
          >
            <FaArrowLeft />
            Back to Products
          </button>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close product details"
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center transition-colors"
          >
            <FaXmark size={20} />
          </button>
        </div>
      )}

      {/* Main Two Column Layout */}
      <div
        className={`product-details-grid grid grid-cols-1 md:grid-cols-2 gap-0 ${
          isModal ? "h-full min-h-0" : ""
        }`}
      >
        {/* LEFT: Product Image Gallery */}
        <div
          className={`product-gallery bg-eatpur-green-dark p-2 ${
            isModal ? "h-full min-h-0 flex flex-col" : "p-4 sm:p-6 md:p-8"
          }`}
        >
          <div
            className={`flex items-center justify-center rounded-2xl bg-white overflow-hidden ${
              isModal
                ? "flex-1 min-h-0"
                : "h-[280px] sm:h-[380px] lg:h-[460px] border border-eatpur-gray-light"
            }`}
          >
            {images.length > 0 ? (
              <img
                src={images[activeImage] || images[0]}
                alt={product.name}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                className="block max-w-full max-h-full w-full h-full object-contain p-3 sm:p-5"
              />
            ) : (
              <p className="text-eatpur-text-light italic">
                No Image Available
              </p>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 mt-3 overflow-x-auto pb-1 shrink-0">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl bg-white p-2 border-2 ${
                    activeImage === index
                      ? "border-white"
                      : "border-eatpur-gray-light"
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    loading="eager"
                    referrerPolicy="no-referrer"
                    className="block w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        {/* MOBILE: Add To Cart - Immediately Below Image */}
        <div className="mobile-cart-section">
          <CartButton
            onClick={() => {
              trackAddToCart(product);
              dispatch({
                type: "ADD_ITEM",
                payload: product,
              });
            }}
            onAnimationComplete={() => {
              dispatch({ type: "OPEN_CART" });
            }}
          />
        </div>
        {/* RIGHT: Product Information */}
        <div
          className={`product-info-section p-5 sm:p-6 lg:p-8 flex flex-col bg-white ${
            isModal ? "h-full min-h-0 overflow-hidden" : ""
          }`}
        >
          <div
            className={
              isModal ? "min-h-0 flex-1 overflow-y-auto overscroll-contain" : ""
            }
          >
            {/* Tabs at the top */}
            <div className="flex flex-wrap items-center gap-2 mb-5 pr-8">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-colors ${
                    activeTab === tab
                      ? "bg-eatpur-green-dark text-white shadow-sm"
                      : "bg-slate-100 text-eatpur-text hover:bg-slate-200"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Product Category and Trending */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              {product.category_name ? (
                <span className="bg-eatpur-green-light/20 text-eatpur-green-dark px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {product.category_name}
                </span>
              ) : (
                <span />
              )}

              {product.is_trending && (
                <span className="bg-eatpur-gold-light/30 text-eatpur-gold-dark px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Trending
                </span>
              )}
            </div>

            {/* Product Name */}
            <h1 className="text-3xl md:text-4xl font-serif font-bold leading-tight text-eatpur-dark">
              {product.name}
            </h1>

            <p className="text-xs font-mono text-eatpur-text-light mt-2 mb-6">
              PID: {product.pid}
            </p>

            {/* Price */}
            <div className="flex flex-wrap items-center gap-4 border-b border-eatpur-gray-light pb-6 mb-6">
              <span className="text-4xl font-bold text-eatpur-dark">
                ₹{product.discounted_price}
              </span>

              {Number(product.fixed_price) >
                Number(product.discounted_price) && (
                <div>
                  <span className="relative text-lg text-eatpur-text-light">
                    ₹{product.fixed_price}
                    <span className="absolute left-0 top-1/2 w-full h-px bg-rose-500 -rotate-12" />
                  </span>

                  <p className="text-xs font-bold text-rose-600">
                    Save {product.discount_percentage}%
                  </p>
                </div>
              )}
            </div>

            {/* Tab Content */}
            <div className="min-h-[220px]">
              {/* Nutrition */}
              {activeTab === "nutrition" && (
                <div>
                  <p className="text-sm md:text-base text-eatpur-text leading-relaxed mb-6 whitespace-pre-line">
                    {product.description || ""}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                    {[
                      ["Protein", `${product.protein || 0}g`],
                      ["Carbs", `${product.carbohydrates || 0}g`],
                      ["Fibre", `${product.fibre || 0}g`],
                      ["Calories", product.calories || 0],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="p-3 sm:p-4 text-center rounded-xl bg-[#FAFCFA] border border-eatpur-gray-light shadow-sm"
                      >
                        <p className="text-[10px] uppercase font-bold text-eatpur-text-light mb-2">
                          {label}
                        </p>

                        <p className="text-base sm:text-lg font-bold font-mono">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ingredients */}
              {activeTab === "ingredients" && (
                <div className="p-5 rounded-2xl bg-[#FAFCFA] border border-eatpur-gray-light text-sm text-eatpur-text leading-relaxed whitespace-pre-line">
                  {product.ingredients ||
                    "100% natural ingredients without artificial additives or preservatives."}
                </div>
              )}

              {/* Cooking Instructions */}
              {activeTab === "instructions to cook" && (
                <div className="p-5 rounded-2xl bg-[#FAFCFA] border border-eatpur-gray-light text-sm text-eatpur-text leading-relaxed whitespace-pre-line">
                  {product.instructions ||
                    product.how_to_use ||
                    product.cooking_instructions ||
                    "Please follow the instructions on the product pack."}
                </div>
              )}

              {/* Reviews */}
              {activeTab === "reviews" && (
                <div className="flex flex-col gap-4">
                  <div className="max-h-[280px] overflow-y-auto space-y-3 pr-1">
                    {loadingReviews ? (
                      <p className="text-sm text-center text-eatpur-text-light">
                        Loading reviews...
                      </p>
                    ) : reviews.length === 0 ? (
                      <p className="text-sm text-center text-eatpur-text-light py-5">
                        No reviews yet. Be the first to review!
                      </p>
                    ) : (
                      reviews.map((review) => (
                        <div
                          key={review.id}
                          className="p-4 rounded-xl bg-slate-50 border border-slate-100"
                        >
                          <div className="flex items-center justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2">
                              {review.avatar ? (
                                <img
                                  src={normalizeImageUrl(review.avatar)}
                                  alt={review.username || "Reviewer"}
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded-full bg-eatpur-green-dark text-white flex items-center justify-center text-xs font-bold">
                                  {review.username?.charAt(0) || "U"}
                                </div>
                              )}

                              <span className="font-bold text-sm">
                                {review.username || "User"}
                              </span>
                            </div>

                            <span className="text-xs font-bold text-eatpur-gold-dark flex items-center gap-1">
                              <FaStar />
                              {review.rating}/5
                            </span>
                          </div>

                          <p className="text-sm text-eatpur-text">
                            {review.content}
                          </p>

                          {review.attached_images?.length > 0 && (
                            <div className="flex gap-2 mt-3">
                              {review.attached_images.map((image) => (
                                <img
                                  key={image.id}
                                  src={normalizeImageUrl(image.image)}
                                  alt="Review attachment"
                                  referrerPolicy="no-referrer"
                                  className="w-16 h-16 object-cover rounded-lg"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Review Form */}
                  <form
                    onSubmit={handleReviewSubmit}
                    className="p-4 rounded-xl border-2 border-eatpur-green-light/30 flex flex-col gap-3"
                  >
                    <h3 className="text-xs font-bold uppercase tracking-wider">
                      Write a Review
                    </h3>

                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setReviewForm((previous) => ({
                              ...previous,
                              rating: star,
                            }))
                          }
                          className="transition-transform hover:scale-110"
                        >
                          <FaStar
                            size={21}
                            className={
                              star <= reviewForm.rating
                                ? "text-yellow-400"
                                : "text-slate-300"
                            }
                          />
                        </button>
                      ))}

                      <span className="text-xs font-bold">
                        {reviewForm.rating
                          ? `${reviewForm.rating}/5`
                          : "Select Rating"}
                      </span>
                    </div>

                    <textarea
                      required
                      rows={3}
                      value={reviewForm.content}
                      onChange={(e) =>
                        setReviewForm((previous) => ({
                          ...previous,
                          content: e.target.value,
                        }))
                      }
                      placeholder="Share your experience..."
                      className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 text-sm outline-none focus:border-eatpur-green-dark resize-none"
                    />

                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleImageChange}
                      className="text-xs"
                    />

                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="self-end px-5 py-2 rounded-full bg-eatpur-green-dark text-white text-xs font-bold uppercase disabled:opacity-50"
                    >
                      {submittingReview ? "Posting..." : "Post Review"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Add To Cart */}
          <div
            className={`desktop-cart-section shrink-0 border-t border-eatpur-gray-light ${
              isModal ? "mt-3 pt-3" : "mt-7 pt-5"
            }`}
          >
            <CartButton
              onClick={() => {
                trackAddToCart(product);
                dispatch({
                  type: "ADD_ITEM",
                  payload: product,
                });
              }}
              onAnimationComplete={() => {
                // Modal stays open; the cart sidebar renders above it (z-index
                // higher than the modal, see CartSidebar.jsx).
                dispatch({ type: "OPEN_CART" });
              }}
            />
          </div>
        </div>
      </div>
    </>
  );

  // Modal display when opened from ProductsPage.
  // Rendered in a portal on document.body with a very high z-index so the
  // navbar and the Farmer Connect popup stay behind the overlay.
  if (isModal) {
    return createPortal(
      <div
        className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4"
        onClick={handleClose}
      >
        <div
          className="relative w-full max-w-6xl h-[calc(100dvh-1rem)] sm:h-[92vh] max-h-[820px] overflow-hidden rounded-xl sm:rounded-3xl border-4 sm:border-[8px] border-eatpur-green-dark bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Floating Close Button */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close product details"
            className="absolute top-3 right-3 z-50 w-11 h-11 rounded-full bg-white shadow-lg hover:bg-slate-100 flex items-center justify-center text-eatpur-dark transition-colors"
          >
            <FaXmark size={20} />
          </button>

          {/* Product Details */}
          <div className="product-details-scroll h-full overflow-hidden">
            {detailsContent}
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  // Normal full-page display for direct URL visits.
  return (
    <div className="min-h-screen bg-eatpur-white-warm pt-20 pb-20">
      <div className="max-w-7xl mx-auto px-3 sm:px-5">
        <div className="overflow-hidden rounded-2xl sm:rounded-3xl bg-white shadow-xl">
          {detailsContent}
        </div>
      </div>
    </div>
  );
}
