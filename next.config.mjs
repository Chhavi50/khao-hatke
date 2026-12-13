/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      // Google Places photo proxy redirect targets — all lhX subdomains used by Google CDN
      { protocol: "https", hostname: "lh1.googleusercontent.com" },
      { protocol: "https", hostname: "lh2.googleusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "lh4.googleusercontent.com" },
      { protocol: "https", hostname: "lh5.googleusercontent.com" },
      { protocol: "https", hostname: "lh6.googleusercontent.com" },
      { protocol: "https", hostname: "places.googleapis.com" },
      { protocol: "https", hostname: "maps.googleapis.com" },
      // Google Street View & Maps static images
      { protocol: "https", hostname: "streetviewpixels-pa.googleapis.com" },
      // Allow admin-configured HTTPS restaurant image URLs without runtime crashes
      { protocol: "https", hostname: "**" },
    ],
  },
};

export default nextConfig;
