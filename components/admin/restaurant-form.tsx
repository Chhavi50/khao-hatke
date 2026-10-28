"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft, Check, AlertCircle } from "lucide-react";
import type { Cuisine, Restaurant, RestaurantCategory } from "@/types";

const ALL_CATEGORIES: RestaurantCategory[] = ["Cafe", "Restaurant", "Fast Food", "Bakery", "Dessert"];
const ALL_CUISINES: Cuisine[] = [
  "Cafe",
  "Pizza",
  "Burgers",
  "Chinese",
  "Indian",
  "Desserts",
  "Healthy",
  "Breakfast",
  "Italian",
  "Continental",
];
const CITIES = ["Chandigarh", "Mohali", "Panchkula", "Delhi", "Zirakpur", "Other"];

interface RestaurantFormProps {
  initialData?: Partial<Restaurant>;
  isEdit?: boolean;
}

export function RestaurantForm({ initialData, isEdit = false }: RestaurantFormProps) {
  const router = useRouter();

  // Basic Information
  const [name, setName] = useState(initialData?.name || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [address, setAddress] = useState(initialData?.address || "");
  const [city, setCity] = useState(initialData?.city || "Chandigarh");
  const [locality, setLocality] = useState(initialData?.locality || "");
  const [state, setState] = useState(initialData?.state || "");
  const [postalCode, setPostalCode] = useState(initialData?.postalCode || "");
  const [contactPhone, setContactPhone] = useState(initialData?.phoneNumber || initialData?.contactPhone || "");
  const [websiteUri, setWebsiteUri] = useState(initialData?.websiteUri || "");
  const [directionsUrl, setDirectionsUrl] = useState(initialData?.directionsUrl || "");
  const [lat, setLat] = useState<string>(initialData?.coordinates?.lat ? String(initialData.coordinates.lat) : "");
  const [lng, setLng] = useState<string>(initialData?.coordinates?.lng ? String(initialData.coordinates.lng) : "");

  // Details
  const [category, setCategory] = useState<RestaurantCategory>(initialData?.category || "Restaurant");
  const [selectedCuisines, setSelectedCuisines] = useState<Cuisine[]>(
    initialData?.cuisines && initialData.cuisines.length > 0 ? initialData.cuisines : ["Indian"]
  );
  const [priceForTwo, setPriceForTwo] = useState<string>(
    initialData?.priceForTwo ? String(initialData.priceForTwo) : "600"
  );
  const [rating, setRating] = useState<string>(initialData?.rating ? String(initialData.rating) : "4.2");
  const [openingHours, setOpeningHours] = useState(initialData?.openingHours || "11:00 AM – 11:00 PM");

  // Dietary & Service
  const [isVeg, setIsVeg] = useState(Boolean(initialData?.isVeg));
  const [isVegan, setIsVegan] = useState(Boolean(initialData?.dietary?.isVegan));
  const [dineIn, setDineIn] = useState(initialData?.serviceModes?.dineIn ?? true);
  const [takeaway, setTakeaway] = useState(initialData?.serviceModes?.takeaway ?? true);
  const [delivery, setDelivery] = useState(initialData?.serviceModes?.delivery ?? false);

  // Images
  const [image, setImage] = useState(initialData?.image || "");
  const [galleryImagesStr, setGalleryImagesStr] = useState(
    initialData?.images && initialData.images.length > 0 ? initialData.images.join("\n") : ""
  );

  // Status Controls
  const [published, setPublished] = useState(initialData?.published ?? true);
  const [active, setActive] = useState(initialData?.active ?? true);

  // Form State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const toggleCuisine = (c: Cuisine) => {
    setSelectedCuisines((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!name.trim()) {
      setErrorMessage("Restaurant name is required.");
      return;
    }
    if (!city.trim()) {
      setErrorMessage("City is required.");
      return;
    }

    const parsedPrice = priceForTwo ? parseFloat(priceForTwo) : null;
    const parsedRating = rating ? parseFloat(rating) : 4.0;
    const parsedLat = lat ? parseFloat(lat) : null;
    const parsedLng = lng ? parseFloat(lng) : null;

    const galleryImages = galleryImagesStr
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      address: address.trim(),
      city: city.trim(),
      locality: locality.trim(),
      state: state.trim(),
      postalCode: postalCode.trim(),
      contactPhone: contactPhone.trim(),
      websiteUri: websiteUri.trim(),
      directionsUrl: directionsUrl.trim(),
      coordinates:
        parsedLat !== null && parsedLng !== null && !isNaN(parsedLat) && !isNaN(parsedLng)
          ? { lat: parsedLat, lng: parsedLng }
          : undefined,
      category,
      cuisines: selectedCuisines.length > 0 ? selectedCuisines : ["Indian"],
      priceForTwo: parsedPrice,
      rating: parsedRating,
      openingHours: openingHours.trim(),
      isVeg,
      dietary: { isVeg, isVegan },
      serviceModes: { dineIn, takeaway, delivery },
      image: image.trim(),
      images: galleryImages.length > 0 ? galleryImages : image.trim() ? [image.trim()] : [],
      published,
      active,
    };

    setIsSubmitting(true);
    try {
      const url = isEdit
        ? `/api/admin/restaurants/${initialData?.id || initialData?.slug}`
        : `/api/admin/restaurants`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save restaurant.");
      }

      setSuccessMessage(
        isEdit
          ? "Restaurant updated successfully!"
          : "Restaurant created and published successfully!"
      );

      setTimeout(() => {
        router.push("/admin/restaurants");
        router.refresh();
      }, 1200);
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errorMessage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-chili/40 bg-chili/10 p-4 text-sm text-chili">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-curry/40 bg-curry/10 p-4 text-sm text-curry-light">
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 1. Basic Information */}
      <section className="rounded-2xl border border-white/10 bg-[#18130E]/80 p-6 backdrop-blur-md">
        <h2 className="font-display text-xl font-bold text-ink">1. Basic Information</h2>
        <p className="mt-1 text-xs text-ink-soft">Enter key restaurant identity and address information.</p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink">
              Restaurant Name <span className="text-chili">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Punjabi By Nature, Cafe Nomad"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink">Short Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the vibe, specialties, and signature dishes..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">
              City <span className="text-chili">*</span>
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Locality / Sector / Area</label>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="e.g. Sector 26, Hauz Khas, Phase 7"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink">Full Street Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="SCO 35, Inner Market, Sector 9-D"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Phone Number</label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Website or Social Link</label>
            <input
              type="url"
              value={websiteUri}
              onChange={(e) => setWebsiteUri(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Latitude (optional)</label>
            <input
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="e.g. 30.7333"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Longitude (optional)</label>
            <input
              type="number"
              step="any"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="e.g. 76.7794"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>
      </section>

      {/* 2. Restaurant Details */}
      <section className="rounded-2xl border border-white/10 bg-[#18130E]/80 p-6 backdrop-blur-md">
        <h2 className="font-display text-xl font-bold text-ink">2. Dining &amp; Menu Details</h2>
        <p className="mt-1 text-xs text-ink-soft">Configure dining categories, cuisine tags, and pricing.</p>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-ink">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RestaurantCategory)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Price for Two (₹)</label>
            <input
              type="number"
              min="50"
              step="50"
              value={priceForTwo}
              onChange={(e) => setPriceForTwo(e.target.value)}
              placeholder="600"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Verified Rating (0 – 5)</label>
            <input
              type="number"
              min="1"
              max="5"
              step="0.1"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              placeholder="4.2"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-ink mb-1.5">Cuisine Tags (Select multiple)</label>
            <div className="flex flex-wrap gap-2">
              {ALL_CUISINES.map((c) => {
                const isSelected = selectedCuisines.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCuisine(c)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-amber-500 text-stone-950 shadow-glow-orange"
                        : "border border-white/10 bg-[#14100C] text-ink-soft hover:text-ink hover:border-white/20"
                    }`}
                  >
                    {isSelected ? `✓ ${c}` : c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-ink">Opening &amp; Closing Hours</label>
            <input
              type="text"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              placeholder="e.g. 10:00 AM – 11:30 PM (Mon–Sun)"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="sm:col-span-3 flex flex-wrap items-center gap-6 pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isVeg}
                onChange={(e) => setIsVeg(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
              />
              Pure Vegetarian
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isVegan}
                onChange={(e) => setIsVegan(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
              />
              Vegan Options Available
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={dineIn}
                onChange={(e) => setDineIn(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
              />
              Dine-in
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={takeaway}
                onChange={(e) => setTakeaway(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
              />
              Takeaway
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={delivery}
                onChange={(e) => setDelivery(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
              />
              Delivery
            </label>
          </div>
        </div>
      </section>

      {/* 3. Photos & Media */}
      <section className="rounded-2xl border border-white/10 bg-[#18130E]/80 p-6 backdrop-blur-md">
        <h2 className="font-display text-xl font-bold text-ink">3. Photography &amp; Images</h2>
        <p className="mt-1 text-xs text-ink-soft">Provide image URLs for the restaurant cover and photo gallery.</p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink">Primary Cover Image URL</label>
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://images.unsplash.com/photo-..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
            {image && (
              <div className="mt-3 h-32 w-48 overflow-hidden rounded-xl border border-white/10 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt="Preview" className="h-full w-full object-cover" />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink">Additional Gallery Image URLs (one per line)</label>
            <textarea
              rows={3}
              value={galleryImagesStr}
              onChange={(e) => setGalleryImagesStr(e.target.value)}
              placeholder="https://images.unsplash.com/...&#10;https://images.unsplash.com/..."
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#120E0A] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/40 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>
      </section>

      {/* 4. Publishing Controls */}
      <section className="rounded-2xl border border-white/10 bg-[#18130E]/80 p-6 backdrop-blur-md">
        <h2 className="font-display text-xl font-bold text-ink">4. Visibility &amp; Publishing Controls</h2>
        <p className="mt-1 text-xs text-ink-soft">
          Control whether this restaurant appears on the public website or remains in draft/inactive status.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#14100C] p-4 cursor-pointer hover:border-white/20">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
            />
            <div>
              <p className="text-sm font-semibold text-ink">Published (Live to public)</p>
              <p className="text-xs text-ink-soft mt-0.5">
                When unchecked, the restaurant is saved as a private Draft visible only in this admin panel.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#14100C] p-4 cursor-pointer hover:border-white/20">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-white/20 bg-stone-900 text-amber-500 focus:ring-amber-500"
            />
            <div>
              <p className="text-sm font-semibold text-ink">Active (Operating)</p>
              <p className="text-xs text-ink-soft mt-0.5">
                Mark as inactive if the restaurant has temporarily closed or moved. Inactive places are hidden from public.
              </p>
            </div>
          </label>
        </div>
      </section>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
        <Link
          href="/admin/restaurants"
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#18130E] px-4 py-2.5 text-xs font-bold text-ink-soft hover:text-ink hover:bg-white/5"
        >
          <ArrowLeft className="h-4 w-4" /> Cancel &amp; Back
        </Link>

        <button
          type="submit"
          disabled={isSubmitting}
          className="orange-glow-btn flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white shadow-glow-orange disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving Restaurant...</span>
            </>
          ) : (
            <span>{isEdit ? "Update Restaurant" : "Save & Publish Restaurant"}</span>
          )}
        </button>
      </div>
    </form>
  );
}
