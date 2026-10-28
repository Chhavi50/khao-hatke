-- ============================================================================
-- Khao Hatke Database Schema (Supabase / PostgreSQL)
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES & ROLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index on role for fast authorization checks
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- Helper function to check if current authenticated user is an administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create a profile when a new user signs up in auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    -- Default to user. First admin can be set via Supabase SQL or admin CLI
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. RESTAURANTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.restaurants (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_description TEXT,
  full_description TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Chandigarh',
  locality TEXT,
  state TEXT DEFAULT 'Punjab / Chandigarh',
  postal_code TEXT,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  category TEXT NOT NULL DEFAULT 'Restaurant',
  cuisines TEXT[] NOT NULL DEFAULT '{}',
  tags TEXT[] NOT NULL DEFAULT '{}',
  features TEXT[] NOT NULL DEFAULT '{}',
  price_range NUMERIC, -- approx price for two in INR
  average_rating NUMERIC(3, 2) NOT NULL DEFAULT 0.0,
  review_count INTEGER NOT NULL DEFAULT 0,
  opening_hours TEXT NOT NULL DEFAULT '10:00 AM - 11:00 PM',
  phone TEXT,
  website TEXT,
  primary_image TEXT NOT NULL,
  gallery_images TEXT[] NOT NULL DEFAULT '{}',
  is_veg BOOLEAN NOT NULL DEFAULT false,
  best_price NUMERIC,
  listed_price NUMERIC,
  offer_text TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  source_type TEXT NOT NULL DEFAULT 'admin' CHECK (source_type IN ('curated', 'admin', 'google_places', 'external')),
  google_place_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_restaurants_slug ON public.restaurants(slug);
CREATE INDEX IF NOT EXISTS idx_restaurants_status ON public.restaurants(status);
CREATE INDEX IF NOT EXISTS idx_restaurants_city ON public.restaurants(city);
CREATE INDEX IF NOT EXISTS idx_restaurants_category ON public.restaurants(category);
CREATE INDEX IF NOT EXISTS idx_restaurants_featured ON public.restaurants(featured);

-- ----------------------------------------------------------------------------
-- 3. MENU CATEGORIES & ITEMS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_menu_categories_rest ON public.menu_categories(restaurant_id);

CREATE TABLE IF NOT EXISTS public.menu_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES public.menu_categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Main Course',
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  image_url TEXT,
  is_veg BOOLEAN NOT NULL DEFAULT false,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_rest ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON public.menu_items(category_name);

-- ----------------------------------------------------------------------------
-- 4. PRICE COMPARISONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.price_comparisons (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  menu_item_id TEXT REFERENCES public.menu_items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  serving_size TEXT NOT NULL DEFAULT 'Standard',
  description TEXT,
  platform TEXT NOT NULL,
  order_type TEXT NOT NULL DEFAULT 'dine-in' CHECK (order_type IN ('dine-in', 'delivery', 'takeaway')),
  item_price NUMERIC,
  delivery_fee NUMERIC DEFAULT 0,
  platform_fee NUMERIC DEFAULT 0,
  packaging_fee NUMERIC DEFAULT 0,
  taxes NUMERIC DEFAULT 0,
  discount NUMERIC DEFAULT 0,
  discount_code TEXT,
  final_price NUMERIC,
  is_available BOOLEAN NOT NULL DEFAULT true,
  unavailable_reason TEXT,
  verification_status TEXT NOT NULL DEFAULT 'verified_manual'
    CHECK (verification_status IN ('verified_menu', 'verified_manual', 'demo_simulated', 'estimated')),
  data_source_type TEXT NOT NULL DEFAULT 'admin_entered'
    CHECK (data_source_type IN ('admin_entered', 'verified_partner', 'simulated_demo')),
  source_url TEXT,
  source_note TEXT,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_price_comparisons_rest ON public.price_comparisons(restaurant_id);

-- ----------------------------------------------------------------------------
-- 5. DEALS AND OFFERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.deals (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  platform TEXT NOT NULL DEFAULT 'Direct',
  discount_type TEXT NOT NULL DEFAULT 'flat' CHECK (discount_type IN ('flat', 'percentage', 'bogo', 'custom')),
  discount_value NUMERIC,
  original_price NUMERIC,
  current_price NUMERIC,
  coupon_code TEXT,
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'expired')),
  terms TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_deals_rest ON public.deals(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_deals_status ON public.deals(status);

-- ----------------------------------------------------------------------------
-- 6. REVIEWS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  rating NUMERIC(2, 1) NOT NULL,
  text TEXT NOT NULL,
  date TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_rest ON public.reviews(restaurant_id);

-- ----------------------------------------------------------------------------
-- 7. USER FAVORITES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.favorites (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_restaurant_favorite UNIQUE (user_id, restaurant_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_restaurant ON public.favorites(restaurant_id);

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read their own profile; admins can read all
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can update profiles" ON public.profiles;
CREATE POLICY "Admins can update profiles" ON public.profiles
  FOR UPDATE USING (public.is_admin());

-- Restaurants:
-- Public can read ONLY published restaurants
DROP POLICY IF EXISTS "Public can view published restaurants" ON public.restaurants;
CREATE POLICY "Public can view published restaurants" ON public.restaurants
  FOR SELECT USING (status = 'published' OR public.is_admin());

-- Only admins can insert, update, delete restaurants
DROP POLICY IF EXISTS "Admins can insert restaurants" ON public.restaurants;
CREATE POLICY "Admins can insert restaurants" ON public.restaurants
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update restaurants" ON public.restaurants;
CREATE POLICY "Admins can update restaurants" ON public.restaurants
  FOR UPDATE USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete restaurants" ON public.restaurants;
CREATE POLICY "Admins can delete restaurants" ON public.restaurants
  FOR DELETE USING (public.is_admin());

-- Menu Categories:
DROP POLICY IF EXISTS "Public can view menu categories of published restaurants" ON public.menu_categories;
CREATE POLICY "Public can view menu categories of published restaurants" ON public.menu_categories
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants WHERE id = menu_categories.restaurant_id AND status = 'published')
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can manage menu categories" ON public.menu_categories;
CREATE POLICY "Admins can manage menu categories" ON public.menu_categories
  FOR ALL USING (public.is_admin());

-- Menu Items:
DROP POLICY IF EXISTS "Public can view menu items of published restaurants" ON public.menu_items;
CREATE POLICY "Public can view menu items of published restaurants" ON public.menu_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants WHERE id = menu_items.restaurant_id AND status = 'published')
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can manage menu items" ON public.menu_items;
CREATE POLICY "Admins can manage menu items" ON public.menu_items
  FOR ALL USING (public.is_admin());

-- Price Comparisons:
DROP POLICY IF EXISTS "Public can view price comparisons of published restaurants" ON public.price_comparisons;
CREATE POLICY "Public can view price comparisons of published restaurants" ON public.price_comparisons
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants WHERE id = price_comparisons.restaurant_id AND status = 'published')
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can manage price comparisons" ON public.price_comparisons;
CREATE POLICY "Admins can manage price comparisons" ON public.price_comparisons
  FOR ALL USING (public.is_admin());

-- Deals:
DROP POLICY IF EXISTS "Public can view active deals of published restaurants" ON public.deals;
CREATE POLICY "Public can view active deals of published restaurants" ON public.deals
  FOR SELECT USING (
    (status = 'active' AND (expires_at IS NULL OR expires_at > now()) AND
     EXISTS (SELECT 1 FROM public.restaurants WHERE id = deals.restaurant_id AND status = 'published'))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can manage deals" ON public.deals;
CREATE POLICY "Admins can manage deals" ON public.deals
  FOR ALL USING (public.is_admin());

-- Reviews:
DROP POLICY IF EXISTS "Public can view reviews of published restaurants" ON public.reviews;
CREATE POLICY "Public can view reviews of published restaurants" ON public.reviews
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.restaurants WHERE id = reviews.restaurant_id AND status = 'published')
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can manage reviews" ON public.reviews;
CREATE POLICY "Admins can manage reviews" ON public.reviews
  FOR ALL USING (public.is_admin());

-- Favorites:
DROP POLICY IF EXISTS "Users can read own favorites" ON public.favorites;
CREATE POLICY "Users can read own favorites" ON public.favorites
  FOR SELECT USING (user_id = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own favorites" ON public.favorites;
CREATE POLICY "Users can insert own favorites" ON public.favorites
  FOR INSERT WITH CHECK (user_id = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Users can delete own favorites" ON public.favorites;
CREATE POLICY "Users can delete own favorites" ON public.favorites
  FOR DELETE USING (user_id = auth.uid()::text OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. SUPABASE STORAGE BUCKET (restaurant-images)
-- ----------------------------------------------------------------------------
-- Create public bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('restaurant-images', 'restaurant-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "Public can read restaurant images" ON storage.objects;
CREATE POLICY "Public can read restaurant images" ON storage.objects
  FOR SELECT USING (bucket_id = 'restaurant-images');

DROP POLICY IF EXISTS "Admins can upload restaurant images" ON storage.objects;
CREATE POLICY "Admins can upload restaurant images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'restaurant-images' AND (public.is_admin() OR auth.role() = 'authenticated'));

DROP POLICY IF EXISTS "Admins can update restaurant images" ON storage.objects;
CREATE POLICY "Admins can update restaurant images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'restaurant-images' AND (public.is_admin() OR auth.role() = 'authenticated'));

DROP POLICY IF EXISTS "Admins can delete restaurant images" ON storage.objects;
CREATE POLICY "Admins can delete restaurant images" ON storage.objects
  FOR DELETE USING (bucket_id = 'restaurant-images' AND (public.is_admin() OR auth.role() = 'authenticated'));
