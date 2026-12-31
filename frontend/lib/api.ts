// ============================================================
// API CONFIG
// ============================================================

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000";


// ============================================================
// AUTH TYPES
// ============================================================

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type ArtisanProfile = {
  id: number;
  user_id: number;
  business_name: string;
  bio?: string | null;
  state?: string | null;
  district?: string | null;
  phone?: string | null;
  craft_specialization?: string | null;
  portfolio_url?: string | null;
  verification_status: "pending" | "verified" | "rejected" | "demo" | string;
  rejection_reason?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
};

export type ArtisanApplication = ArtisanProfile & {
  applicant_name: string;
  applicant_email: string;
};

export type SellerOrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  seller_status: string;
  seller_updated_at?: string | null;
};

export type SellerOrder = {
  id: number;
  created_at: string;
  status: string;
  total_amount: number;
  buyer_name: string;
  buyer_email: string;
  shipping_name?: string | null;
  shipping_phone?: string | null;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_state?: string | null;
  shipping_pincode?: string | null;
  payment_method?: string | null;
  items: SellerOrderItem[];
};


export type LoginResponse = {
  access_token: string;
  token_type: string;
};

export type OrderItemInput = { product_id: number; quantity: number };
export type CheckoutOrderInput = {
  items: OrderItemInput[];
  shipping_name?: string;
  shipping_email?: string;
  shipping_phone?: string;
  shipping_address?: string;
  shipping_city?: string;
  shipping_state?: string;
  shipping_pincode?: string;
  payment_method: "cod" | "demo";
};
export type OrderItem = { id: number; product_id: number; product_name: string; quantity: number; price: number; seller_status?: SellerOrderItemStatus; seller_name?: string };
export type Order = {
  id: number;
  user_id: number;
  total_amount: number;
  status: string;
  is_demo?: boolean;
  created_at?: string;
  shipping_name?: string | null;
  shipping_email?: string | null;
  shipping_phone?: string | null;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_state?: string | null;
  shipping_pincode?: string | null;
  payment_method?: string | null;
  items?: OrderItem[];
};

export type ArtisanProfile = {
  id: number;
  user_id: number;
  business_name: string;
  bio?: string | null;
  state?: string | null;
  district?: string | null;
  phone?: string | null;
  craft_specialization?: string | null;
  portfolio_url?: string | null;
  verification_status: "pending" | "verified" | "rejected" | string;
  rejection_reason?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
};

export type ArtisanApplication = ArtisanProfile & {
  applicant_name: string;
  applicant_email: string;
};

export type SellerOrderItemStatus = "awaiting_acceptance" | "accepted" | "rejected" | "processing" | "shipped" | "delivered";
export type SellerOrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  price: number;
  seller_status: SellerOrderItemStatus;
  seller_updated_at?: string | null;
};
export type SellerOrder = {
  id: number;
  created_at?: string;
  status: string;
  customer_name: string;
  customer_email: string;
  shipping_name?: string | null;
  shipping_phone?: string | null;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_state?: string | null;
  shipping_pincode?: string | null;
  payment_method?: string | null;
  seller_total: number;
  items: SellerOrderItem[];
};


// ============================================================
// AI LISTING TYPES
// ============================================================

export type AIListing = {
  product_name: string;
  description: string;
  material: string;
  product_type: string;
  craft_name: string;
  region: string;
  state: string;
  ocr_text: string;
  tags: string[];
  visual_features: string[];
  confidence: "high" | "medium" | "low" | string;
};


// ============================================================
// CRAFT TYPES
// ============================================================

export type Craft = {
  id: number;
  name: string;
  description?: string;
  state?: string;
  region?: string;
  material?: string;
  technique?: string;
  gi_status?: string;
};


export type CraftProduct = {
  id: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  material?: string;
  dimensions?: string;
  production_time_days?: number;
  artisan_id: number;
  craft_id: number;
};


export type CraftDetails = {
  craft: Craft;
  products: CraftProduct[];
};


// ============================================================
// PRODUCT TYPES
// ============================================================

export type ProductImage = {
  id: number;
  product_id: number;
  image_url: string;
  is_primary: boolean;
  source_page_url?: string | null;
  photographer?: string | null;
  license_name?: string | null;
  license_url?: string | null;
};


export type Product = {
  id: number;
  artisan_id: number;
  craft_id: number;
  name: string;
  description?: string;
  price: number;
  compare_at_price?: number | null;
  stock: number;
  material?: string;
  dimensions?: string;
  production_time_days?: number;
  is_active?: boolean;
  is_demo?: boolean;
  source_name?: string | null;
  source_url?: string | null;
};


// ============================================================
// RAG / AI TYPES
// ============================================================

export type AISource = {
  state?: string;
  district?: string;
  category?: string;
  gi_status?: string;
  distance?: number;
  craft_name?: string;
  product?: string;
};


export type AIResult = {
  success: boolean;
  answer: string;
  sources?: AISource[];
};


// ============================================================
// PRICE ESTIMATOR TYPES
// ============================================================

export type PriceEstimateRequest = {
  product_name: string;
  material: string;
  product_type: string;
  mrp: number;
};


export type ComparableProduct = {
  product_name: string;
  selling_price: number;
  material?: string;
  product_type?: string;
  source?: string;
  url?: string;
};


export type PriceEstimateResult = {
  success: boolean;

  data: {
    predicted_price: number;

    estimated_range?: {
      min: number;
      max: number;
    };

    price_range?: {
      min: number;
      max: number;
    };

    confidence: string;

    comparison_basis?: string;

    comparable_products_count?: number;

    comparable_products?: ComparableProduct[];
  };
};


// ============================================================
// IMAGE UPLOAD TYPES
// ============================================================

export type ProductImageUploadResult = {
  success: boolean;
  filename: string;
  image_url: string;
  message: string;
  storage?: "cloudinary" | "local";
};


// ============================================================
// GENERIC API FETCH
// ============================================================

async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  // ----------------------------------------------------------
  // Get JWT token
  // ----------------------------------------------------------

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem(
          "hastkatha_token"
        )
      : null;


  // ----------------------------------------------------------
  // Headers
  // ----------------------------------------------------------

  const headers: HeadersInit = {
    "Content-Type": "application/json",

    ...(options.headers || {}),
  };


  // ----------------------------------------------------------
  // Authorization
  // ----------------------------------------------------------

  if (token) {

    (
      headers as Record<string, string>
    ).Authorization =
      `Bearer ${token}`;

  }


  // ----------------------------------------------------------
  // Request
  // ----------------------------------------------------------

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), 75_000);
  const requestSignal = options.signal
    ? AbortSignal.any([options.signal, timeoutController.signal])
    : timeoutController.signal;

  let response: Response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      signal: requestSignal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The request took too long. The free backend may be waking up; please retry in a moment.");
    }
    throw new Error("Could not reach the HASTKATHA backend. It may be waking up; please retry in a moment.");
  } finally {
    clearTimeout(timeoutId);
  }


  // ----------------------------------------------------------
  // Error handling
  // ----------------------------------------------------------

  if (!response.ok) {

    let message =
      `API error: ${response.status}`;


    try {

      const errorData =
        await response.json();

      message =
        errorData.detail ||
        errorData.message ||
        message;

    } catch {

      // Ignore JSON parsing error

    }


    throw new Error(message);

  }


  // ----------------------------------------------------------
  // Response
  // ----------------------------------------------------------

  return response.json();
}


// ============================================================
// API
// ============================================================

export const api = {

  waitForCatalogReady: async (timeoutMs: number = 120_000): Promise<void> => {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 10_000);

      try {
        const response = await fetch(`${API_URL}/health`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Backend health check failed: ${response.status}`);
        }

        const health = await response.json() as {
          catalog_ready?: boolean;
          catalog_error?: string | null;
        };

        if (health.catalog_error) {
          throw new Error(`Marketplace catalogue setup failed: ${health.catalog_error}`);
        }

        if (health.catalog_ready === true) return;
      } catch (error) {
        if (error instanceof Error && error.message.startsWith("Marketplace catalogue setup failed:")) {
          throw error;
        }
        // Render may still be waking up. Keep polling until the bounded timeout.
      } finally {
        window.clearTimeout(timeout);
      }

      await new Promise((resolve) => window.setTimeout(resolve, 2_000));
    }

    throw new Error("The marketplace is still starting up. Please refresh and try again in a moment.");
  },


  // ==========================================================
  // AUTH
  // ==========================================================

  login: async (
    email: string,
    password: string
  ): Promise<LoginResponse> => {

    const response =
      await apiFetch<LoginResponse>(
        "/auth/login",
        {
          method: "POST",

          body: JSON.stringify({
            email,
            password,
          }),
        }
      );


    // Save JWT

    if (
      typeof window !== "undefined" &&
      response.access_token
    ) {

      localStorage.setItem(
        "hastkatha_token",
        response.access_token
      );

    }


    return response;
  },


  register: (data: { name: string; email: string; password: string; role?: "customer" }) =>
    apiFetch<User>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ ...data, role: data.role ?? "customer" }),
    }),

  googleLogin: async (credential: string): Promise<LoginResponse> => {
    const response = await apiFetch<LoginResponse>("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential }),
    });
    if (typeof window !== "undefined" && response.access_token) {
      localStorage.setItem("hastkatha_token", response.access_token);
    }
    return response;
  },

  // ----------------------------------------------------------
  // Current user
  // ----------------------------------------------------------

  getMe: () =>
    apiFetch<User>("/auth/me"),

  applyAsArtisan: (data: {
    business_name: string;
    bio?: string;
    state: string;
    district: string;
    phone: string;
    craft_specialization: string;
    portfolio_url?: string;
  }) => apiFetch<ArtisanProfile>("/artisans/apply", {
    method: "POST",
    body: JSON.stringify(data),
  }),

  getMyArtisanProfile: () => apiFetch<ArtisanProfile>("/artisans/me"),

  getArtisanApplications: (status: "pending" | "verified" | "rejected" | "all" = "pending") =>
    apiFetch<ArtisanApplication[]>(`/artisans/admin/applications?application_status=${status}`),

  reviewArtisanApplication: (artisanId: number, decision: "verified" | "rejected", rejection_reason?: string) =>
    apiFetch<ArtisanApplication>(`/artisans/${artisanId}/review`, {
      method: "PATCH",
      body: JSON.stringify({ decision, rejection_reason }),
    }),


  // Keep this for older pages if needed

  getCurrentUser: () =>
    apiFetch<User>(
      "/auth/me"
    ),


  // ----------------------------------------------------------
  // Logout
  // ----------------------------------------------------------

  logout: () => {

    if (
      typeof window !== "undefined"
    ) {

      localStorage.removeItem(
        "hastkatha_token"
      );

    }

  },


  // ==========================================================
  // CRAFTS
  // ==========================================================

  getCrafts: (params?: {
    state?: string;
    gi_status?: string;
    search?: string;
    skip?: number;
    limit?: number;
  }) => {

    const searchParams =
      new URLSearchParams();


    if (params?.state) {

      searchParams.set(
        "state",
        params.state
      );

    }


    if (params?.gi_status) {

      searchParams.set(
        "gi_status",
        params.gi_status
      );

    }


    if (params?.search) {

      searchParams.set(
        "search",
        params.search
      );

    }


    searchParams.set(
      "skip",
      String(
        params?.skip ?? 0
      )
    );


    searchParams.set(
      "limit",
      String(
        params?.limit ?? 50
      )
    );


    return apiFetch<Craft[]>(
      `/crafts/?${searchParams.toString()}`
    );

  },


  getCraft: (
    craftId: number
  ) =>
    apiFetch<Craft>(
      `/crafts/${craftId}`
    ),


  getCraftDetails: (
    craftId: number
  ) =>
    apiFetch<CraftDetails>(
      `/crafts/${craftId}/details`
    ),


  // ==========================================================
  // PRODUCTS
  // ==========================================================

  getProducts: (params?: {
    search?: string;
    craft_id?: number;
    skip?: number;
    limit?: number;
  }) => {

    const searchParams =
      new URLSearchParams();


    if (params?.search) {

      searchParams.set(
        "search",
        params.search
      );

    }


    if (params?.craft_id) {

      searchParams.set(
        "craft_id",
        String(params.craft_id)
      );

    }


    searchParams.set(
      "skip",
      String(
        params?.skip ?? 0
      )
    );


    searchParams.set(
      "limit",
      String(
        params?.limit ?? 50
      )
    );


    return apiFetch<Product[]>(
      `/products/?${searchParams.toString()}`
    );

  },


  // ----------------------------------------------------------
  // Single product
  // ----------------------------------------------------------

  getProduct: (
    productId: number
  ) =>
    apiFetch<Product>(
      `/products/${productId}`
    ),


  // ----------------------------------------------------------
  // Seller's products
  // ----------------------------------------------------------

  getMyProducts: () => apiFetch<Product[]>("/products/my"),

  updateProductInventory: (productId: number, data: { price?: number; stock?: number; is_active?: boolean }) =>
    apiFetch<Product>(`/products/${productId}/inventory`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),


  // ----------------------------------------------------------
  // CREATE PRODUCT
  // ----------------------------------------------------------

  createProduct: (data: {
    craft_id: number;
    name: string;
    description?: string;
    price: number;
    stock: number;
    material?: string;
    dimensions?: string;
    production_time_days?: number;
  }) =>
    apiFetch<Product>(
      "/products/",
      {
        method: "POST",

        body: JSON.stringify(
          data
        ),
      }
    ),

  updateProductInventory: (productId: number, updates: {
    price?: number;
    stock?: number;
    is_active?: boolean;
  }) => apiFetch<Product>("/products/" + productId + "/inventory", {
    method: "PATCH",
    body: JSON.stringify(updates),
  }),


  createOrder: (data: CheckoutOrderInput) =>
    apiFetch<Order>("/orders/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getOrders: () => apiFetch<Order[]>("/orders/"),

  getSellerOrders: () => apiFetch<SellerOrder[]>("/orders/seller"),

  updateSellerOrderItemStatus: (itemId: number, status: SellerOrderItemStatus) =>
    apiFetch<{ id: number; seller_status: SellerOrderItemStatus }>(
      "/orders/items/" + itemId + "/seller-status",
      { method: "PATCH", body: JSON.stringify({ status }) }
    ),

  applyToSell: (data: {
    business_name: string;
    bio?: string;
    state: string;
    district: string;
    phone: string;
    craft_specialization: string;
    portfolio_url?: string;
  }) => apiFetch<ArtisanProfile>("/artisans/apply", {
    method: "POST",
    body: JSON.stringify(data),
  }),

  getMyArtisanProfile: () => apiFetch<ArtisanProfile>("/artisans/me"),

  getArtisanApplications: (applicationStatus: "pending" | "verified" | "rejected" | "all" = "pending") =>
    apiFetch<ArtisanApplication[]>(
      "/artisans/admin/applications?application_status=" + encodeURIComponent(applicationStatus)
    ),

  reviewArtisanApplication: (
    artisanId: number,
    decision: "verified" | "rejected",
    rejection_reason?: string
  ) => apiFetch<ArtisanApplication>("/artisans/" + artisanId + "/review", {
    method: "PATCH",
    body: JSON.stringify({ decision, rejection_reason }),
  }),

  getSellerOrders: () => apiFetch<SellerOrder[]>("/orders/seller"),

  updateSellerOrderItemStatus: (itemId: number, status: "accepted" | "preparing" | "shipped" | "delivered" | "cancelled") =>
    apiFetch<{ success: boolean; item_id: number; seller_status: string; order_status: string }>(
      `/orders/seller/items/${itemId}/status`,
      { method: "PATCH", body: JSON.stringify({ status }) }
    ),

  // ==========================================================
  // PRODUCT IMAGES
  // ==========================================================

  getProductImages: (
    productId: number
  ) =>
    apiFetch<ProductImage[]>(
      `/product-image/product/${productId}`
    ),


  // ----------------------------------------------------------
  // Attach image to product
  // ----------------------------------------------------------

  createProductImage: (data: {
    product_id: number;
    image_url: string;
    is_primary?: boolean;
  }) =>
    apiFetch<ProductImage>(
      "/product-image/",
      {
        method: "POST",

        body: JSON.stringify({
          product_id:
            data.product_id,

          image_url:
            data.image_url,

          is_primary:
            data.is_primary ?? true,
        }),
      }
    ),


  // ==========================================================
  // IMAGE UPLOAD
  // ==========================================================

  uploadProductImage: async (
    file: File
  ): Promise<ProductImageUploadResult> => {

    const formData =
      new FormData();


    formData.append(
      "file",
      file
    );


    // Get JWT

    const token =
      typeof window !== "undefined"
        ? localStorage.getItem(
            "hastkatha_token"
          )
        : null;


    const headers: HeadersInit = {};


    if (token) {

      (
        headers as Record<string, string>
      ).Authorization =
        `Bearer ${token}`;

    }


    const response =
      await fetch(
        `${API_URL}/upload/product-image`,
        {
          method: "POST",

          headers,

          body: formData,
        }
      );


    if (!response.ok) {

      let message =
        `Upload failed: ${response.status}`;


      try {

        const errorData =
          await response.json();

        message =
          errorData.detail ||
          errorData.message ||
          message;

      } catch {

        // Ignore

      }


      throw new Error(message);

    }


    return response.json();

  },


  // ==========================================================
  // AI PRODUCT LISTING
  // ==========================================================

  generateProductListing: async (
    file: File
  ): Promise<{
    success: boolean;
    data: AIListing;
  }> => {

    const formData =
      new FormData();


    formData.append(
      "file",
      file
    );


    // Get JWT

    const token =
      typeof window !== "undefined"
        ? localStorage.getItem(
            "hastkatha_token"
          )
        : null;


    const headers: HeadersInit = {};


    if (token) {

      (
        headers as Record<string, string>
      ).Authorization =
        `Bearer ${token}`;

    }


    const response =
      await fetch(
        `${API_URL}/api/ai/generate-listing`,
        {
          method: "POST",

          headers,

          body: formData,
        }
      );


    if (!response.ok) {

      let message =
        `AI generation failed: ${response.status}`;


      try {

        const errorData =
          await response.json();

        message =
          errorData.detail ||
          errorData.message ||
          message;

      } catch {

        // Ignore

      }


      throw new Error(message);

    }


    return response.json();

  },


  // ==========================================================
  // RAG AI ASSISTANT
  // ==========================================================

  askAI: (
    question: string,
    topK: number = 5
  ) =>
    apiFetch<AIResult>(
      "/api/rag/ask",
      {
        method: "POST",

        body: JSON.stringify({
          question,
          top_k: topK,
        }),
      }
    ),


  // ==========================================================
  // PRICE ESTIMATOR
  // ==========================================================

  estimatePrice: (
    data: PriceEstimateRequest
  ) =>
    apiFetch<PriceEstimateResult>(
      "/api/ml/price-estimate",
      {
        method: "POST",

        body: JSON.stringify(
          data
        ),
      }
    ),

};


// ============================================================
// EXPORT API URL
// ============================================================

export {
  API_URL,
};