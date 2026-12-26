// src/utils/fixMediaUrl.js

export const fixMediaUrl = (url) => {
  if (typeof url !== "string" || !url.trim()) return url;

  const normalizedUrl = url.trim();
  const isLocalHost =
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);

  if (isLocalHost) {
    const localMediaOrigin = "http://localhost:8000";
    const productionMediaPath = normalizedUrl.match(
      /^https?:\/\/(?:66\.116\.207\.88|(?:www\.)?eatpur\.in)(\/media\/.*)$/i,
    )?.[1];

    if (productionMediaPath) {
      return `${localMediaOrigin}${productionMediaPath}`;
    }

    if (!/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(normalizedUrl)) {
      return `${localMediaOrigin}/${normalizedUrl.replace(/^\/+/, "")}`;
    }

    return normalizedUrl;
  }

  return normalizedUrl.replace(
    "http://66.116.207.88/media/",
    "http://66.116.207.88:2203/media/",
  );
};