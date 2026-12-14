const getProductPrice = (product) =>
  Number(
    product.discounted_price ||
      product.fixed_price ||
      product.price ||
      0,
  );

export const trackAddToCart = (product) => {
  const productId = product.id ?? product.pid;
  const price = getProductPrice(product);

  trackMetaPixel("AddToCart", {
    content_ids: [String(productId)],
    content_type: "product",
    content_name: product.name,
    value: price,
    currency: "INR",
    contents: [{ id: String(productId), quantity: 1, item_price: price }],
  });
};

export const trackPurchase = (items, value) => {
  const contents = items.map((item) => ({
    id: String(item.id ?? item.pid),
    quantity: item.quantity,
    item_price: Number(item.price || 0),
  }));

  trackMetaPixel("Purchase", {
    content_ids: contents.map((item) => item.id),
    content_type: "product",
    contents,
    value: Number(value),
    currency: "INR",
  });
};

const trackMetaPixel = (eventName, parameters) => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", eventName, parameters);
  }
};
