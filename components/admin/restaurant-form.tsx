"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createRestaurantAction, updateRestaurantAction, type RestaurantInput } from "@/app/actions/admin";
import { generateSlug } from "@/lib/db/restaurants";
import type { DbRestaurant } from "@/lib/db/mappers";
import {
  Upload,
  Image as ImageIcon,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Sparkles,
  MapPin,
  Clock,
  Phone,
  Globe,
  Plus,
  X,
} from "lucide-react";

const CATEGORIES = ["Restaurant", "Cafe", "Fast Food", "Bakery", "Dessert"];

const CUISINES = [
  "Indian",
  "Cafe",
  "Pizza",
  "Burgers",
  "Chinese",
  "Desserts",
  "Healthy",
  "Breakfast",
  "Italian",
  "Continental",
];

const PERFECT_FOR = ["Study", "Work", "Date", "Friends", "Celebrations", "Late Night"];

const FEATURES = ["Wifi", "Study Friendly", "Outdoor Seating", "Delivery", "Dine-in", "Cozy"];

interface Props {
  initialData?: DbRestaurant;
  isEditing?: boolean;
}

export function RestaurantForm({ initialData, isEditing = false }: Props) {
  const router = useRouter();

  // Basic Info
  const [name, setName] = useState(initialData?.name || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initialData?.slug));
  const [shortDescription, setShortDescription] = useState(initialData?.short_description || "");
  const [fullDescription, setFullDescription] = useState(initialData?.full_description || "");

  // Location
  const [address, setAddress] = useState(initialData?.address || "");
  const [city, setCity] = useState(initialData?.city || "Chandigarh");
  const [locality, setLocality] = useState(initialData?.locality || "");
  const [state, setState] = useState(initialData?.state || "Punjab / Chandigarh");
  const [postalCode, setPostalCode] = useState(initialData?.postal_code || "");
  const [latitude, setLatitude] = useState<string>(initialData?.latitude?.toString() || "");
  const [longitude, setLongitude] = useState<string>(initialData?.longitude?.toString() || "");

  // Categorization
  const [category, setCategory] = useState(initialData?.category || "Restaurant");
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>(initialData?.cuisines || ["Indian"]);
  const [selectedTags, setSelectedTags] = useState<string[]>(initialData?.tags || ["Friends"]);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(initialData?.features || ["Dine-in"]);

  // Details & Pricing
  const [priceRange, setPriceRange] = useState<string>(initialData?.price_range?.toString() || "800");
  const [openingHours, setOpeningHours] = useState(initialData?.opening_hours || "10:00 AM - 11:00 PM");
  const [phone, setPhone] = useState(initialData?.phone || "");
  const [website, setWebsite] = useState(initialData?.website || "");
  const [googlePlaceId, setGooglePlaceId] = useState(initialData?.google_place_id || "");

  // Images
  const [primaryImage, setPrimaryImage] = useState(
    initialData?.primary_image ||
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop"
  );
  const [galleryImages, setGalleryImages] = useState<string[]>(initialData?.gallery_images || []);
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Status & Flags
  const [isVeg, setIsVeg] = useState(initialData?.is_veg || false);
  const [featured, setFeatured] = useState(initialData?.featured || false);
  const [status, setStatus] = useState<"draft" | "published" | "archived">(initialData?.status || "published");

  // Feedback states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Auto-generate slug when name changes (unless user manually customized it)
  function handleNameChange(newName: string) {
    setName(newName);
    if (!slugEdited) {
      setSlug(generateSlug(newName));
    }
  }

  function toggleItem(list: string[], item: string, setter: (val: string[]) => void) {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  }

  // Handle direct file upload to Supabase Storage
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, isGallery = false) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Image upload failed");
      }

      if (isGallery) {
        setGalleryImages((prev) => [...prev, data.url]);
      } else {
        setPrimaryImage(data.url);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Image upload failed";
      setErrorMessage(msg);
    } finally {
      setIsUploading(false);
    }
  }

  function addGalleryUrl() {
    if (newGalleryUrl.trim()) {
      setGalleryImages((prev) => [...prev, newGalleryUrl.trim()]);
      setNewGalleryUrl("");
    }
  }

  function removeGalleryImage(idx: number) {
    setGalleryImages((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      if (!name.trim()) throw new Error("Restaurant name is required.");
      if (!address.trim()) throw new Error("Address is required.");
      if (!city.trim()) throw new Error("City is required.");
      if (!primaryImage.trim()) throw new Error("Primary image is required.");

      const payload: RestaurantInput = {
        name: name.trim(),
        slug: slug.trim() || generateSlug(name),
        short_description: shortDescription.trim() || undefined,
        full_description: fullDescription.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        locality: locality.trim() || undefined,
        state: state.trim() || undefined,
        postal_code: postalCode.trim() || undefined,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        category,
        cuisines: selectedCuisines,
        tags: selectedTags as any,
        features: selectedFeatures as any,
        price_range: priceRange ? parseInt(priceRange, 10) : null,
        opening_hours: openingHours.trim(),
        phone: phone.trim() || undefined,
        website: website.trim() || undefined,
        primary_image: primaryImage.trim(),
        gallery_images: galleryImages,
        is_veg: isVeg,
        featured,
        status,
        google_place_id: googlePlaceId.trim() || undefined,
      };

      if (isEditing && initialData?.id) {
        const res = await updateRestaurantAction(initialData.id, payload);
        if (!res.success) throw new Error(res.error || "Failed to update restaurant.");
        setSuccessMessage("Restaurant updated successfully! Changes are live on the website.");
      } else {
        const res = await createRestaurantAction(payload);
        if (!res.success) throw new Error(res.error || "Failed to create restaurant.");
        setSuccessMessage("Restaurant created and saved to database successfully!");
        setTimeout(() => {
          router.push("/admin/restaurants");
        }, 1500);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-800 pb-5">
        <div>
          <Link
            href="/admin/restaurants"
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-white mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Restaurants</span>
          </Link>
          <h1 className="font-display text-2xl font-bold text-white">
            {isEditing ? `Edit: ${initialData?.name}` : "Add New Restaurant"}
          </h1>
          <p className="mt-1 text-xs text-stone-400">
            {isEditing
              ? "Update details, replace images, or change publication status."
              : "Create a new restaurant listing without editing application code."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving to Database...</span>
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                <span>{isEditing ? "Save Changes" : "Create & Publish"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/40 p-4 text-xs text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-4 text-xs text-emerald-300">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* SECTION 1: Basic Information */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Basic Venue Information
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-300">
              Restaurant Name <span className="text-orange-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Spice Symphony Bistro"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">
              URL Slug <span className="text-stone-500 font-mono text-[10px]">(Auto-generated, editable)</span>
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
              placeholder="spice-symphony-bistro"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 text-xs font-mono text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-300">Short Summary / Catchphrase</label>
          <input
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="A vibrant cafe in Sector 26 known for authentic copper-pot biryani and craft shakes."
            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-300">Full Description / About</label>
          <textarea
            rows={3}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Detailed background about ambience, specialities, seating options, and story..."
            className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
          />
        </div>
      </div>

      {/* SECTION 2: Images & Gallery */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Restaurant Photography
        </h2>

        {/* Primary Image Upload & Preview */}
        <div>
          <label className="block text-xs font-medium text-stone-300 mb-1">
            Primary Cover Image <span className="text-orange-400">*</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="relative h-32 w-48 shrink-0 overflow-hidden rounded-xl border border-stone-800 bg-stone-900">
              {primaryImage ? (
                <Image src={primaryImage} alt="Cover Preview" fill className="object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-stone-600">
                  <ImageIcon className="h-6 w-6" />
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2 w-full">
              <input
                type="text"
                value={primaryImage}
                onChange={(e) => setPrimaryImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-800 bg-stone-900 px-3 py-1.5 text-xs font-medium text-stone-300 hover:border-orange-500 hover:text-white">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isUploading ? "Uploading..." : "Upload from Computer"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, false)}
                    className="hidden"
                  />
                </label>
                <span className="text-[11px] text-stone-500">Supported: JPG, PNG, WebP (Max 5MB)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Gallery Images */}
        <div className="pt-2">
          <label className="block text-xs font-medium text-stone-300 mb-1">Additional Gallery Photos</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newGalleryUrl}
              onChange={(e) => setNewGalleryUrl(e.target.value)}
              placeholder="Paste additional image URL"
              className="flex-1 rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={addGalleryUrl}
              className="rounded-xl border border-stone-800 bg-stone-900 px-3 py-2 text-xs font-medium text-stone-300 hover:text-white"
            >
              Add URL
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-800 bg-stone-900 px-3 py-2 text-xs font-medium text-stone-300 hover:text-white">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, true)}
                className="hidden"
              />
            </label>
          </div>

          {/* Gallery Thumbnails */}
          {galleryImages.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {galleryImages.map((url, idx) => (
                <div key={idx} className="relative h-16 w-24 overflow-hidden rounded-lg border border-stone-800 group">
                  <Image src={url} alt="Gallery" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(idx)}
                    className="absolute right-1 top-1 rounded bg-black/70 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 3: Location & Coordinates */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Location &amp; Address
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-300">
              Street Address <span className="text-orange-400">*</span>
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. SCO 18, Inner Market, Sector 7-C"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">
              City <span className="text-orange-400">*</span>
            </label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Chandigarh"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2.5 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-300">Locality / Sector</label>
            <input
              type="text"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              placeholder="Sector 7"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">State</label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Punjab / Chandigarh"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Latitude (GPS)</label>
            <input
              type="number"
              step="any"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="30.7333"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Longitude (GPS)</label>
            <input
              type="number"
              step="any"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="76.7794"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* SECTION 4: Category, Cuisines, & Tags */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Category &amp; Cuisines
        </h2>

        <div>
          <label className="block text-xs font-medium text-stone-300 mb-1.5">Primary Category</label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? "bg-orange-500 text-white font-bold shadow-md shadow-orange-950/40"
                    : "bg-stone-900/80 text-stone-400 border border-stone-800 hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-300 mb-1.5">Cuisines Offered</label>
          <div className="flex flex-wrap gap-1.5">
            {CUISINES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggleItem(selectedCuisines, c, setSelectedCuisines)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  selectedCuisines.includes(c)
                    ? "bg-orange-500/20 text-orange-300 border border-orange-500/50"
                    : "bg-stone-900/60 text-stone-400 border border-stone-800 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-300 mb-1.5">Perfect For (Tags)</label>
          <div className="flex flex-wrap gap-1.5">
            {PERFECT_FOR.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleItem(selectedTags, tag, setSelectedTags)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  selectedTags.includes(tag)
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/50"
                    : "bg-stone-900/60 text-stone-400 border border-stone-800 hover:text-white"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-300 mb-1.5">Features &amp; Amenities</label>
          <div className="flex flex-wrap gap-1.5">
            {FEATURES.map((feat) => (
              <button
                key={feat}
                type="button"
                onClick={() => toggleItem(selectedFeatures, feat, setSelectedFeatures)}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  selectedFeatures.includes(feat)
                    ? "bg-sky-500/20 text-sky-300 border border-sky-500/50"
                    : "bg-stone-900/60 text-stone-400 border border-stone-800 hover:text-white"
                }`}
              >
                {feat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 5: Operational Details */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Operational &amp; Contact Info
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-300">Approx. Price for Two (₹)</label>
            <input
              type="number"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              placeholder="700"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Opening Hours</label>
            <input
              type="text"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
              placeholder="10:00 AM - 11:00 PM"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Contact Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-300">Website or Instagram Link</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://instagram.com/myrestaurant"
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300">Google Place ID (Optional)</label>
            <input
              type="text"
              value={googlePlaceId}
              onChange={(e) => setGooglePlaceId(e.target.value)}
              placeholder="ChIJ..."
              className="mt-1 w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white placeholder-stone-500 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* SECTION 6: Publication & Visibility */}
      <div className="rounded-2xl border border-stone-800 bg-[#16120e] p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-white border-b border-stone-800/80 pb-2">
          Publication &amp; Status
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full rounded-xl border border-stone-800 bg-stone-900/80 px-3.5 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
            >
              <option value="published">Published (Visible on site)</option>
              <option value="draft">Draft (Hidden from visitors)</option>
              <option value="archived">Archived (Unlisted)</option>
            </select>
          </div>

          <div className="flex items-center gap-3 pt-4">
            <input
              type="checkbox"
              id="isVeg"
              checked={isVeg}
              onChange={(e) => setIsVeg(e.target.checked)}
              className="h-4 w-4 rounded border-stone-800 bg-stone-900 text-orange-500 focus:ring-orange-500"
            />
            <label htmlFor="isVeg" className="text-xs font-medium text-stone-300 cursor-pointer">
              Pure Vegetarian Venue
            </label>
          </div>

          <div className="flex items-center gap-3 pt-4">
            <input
              type="checkbox"
              id="featured"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-stone-800 bg-stone-900 text-orange-500 focus:ring-orange-500"
            />
            <label htmlFor="featured" className="text-xs font-medium text-stone-300 cursor-pointer">
              Featured on Homepage
            </label>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end gap-3 pt-4">
        <Link
          href="/admin/restaurants"
          className="rounded-xl border border-stone-800 bg-stone-900/60 px-5 py-2.5 text-xs font-semibold text-stone-300 hover:text-white"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-orange-950/40 hover:brightness-110 disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <CheckCircle className="h-4 w-4" />
              <span>{isEditing ? "Save Changes" : "Create Restaurant"}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
