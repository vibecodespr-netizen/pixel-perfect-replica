export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          branch_id: string
          created_at: string
          customer_name: string
          email: string | null
          ends_at: string
          id: string
          manage_token: string
          notes: string | null
          phone: string
          reference: string
          service_id: string
          staff_id: string | null
          starts_at: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          customer_name: string
          email?: string | null
          ends_at: string
          id?: string
          manage_token?: string
          notes?: string | null
          phone: string
          reference: string
          service_id: string
          staff_id?: string | null
          starts_at: string
          status?: string
          user_id?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          customer_name?: string
          email?: string | null
          ends_at?: string
          id?: string
          manage_token?: string
          notes?: string | null
          phone?: string
          reference?: string
          service_id?: string
          staff_id?: string | null
          starts_at?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          record_id: string | null
          summary: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id?: string | null
          summary?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          record_id?: string | null
          summary?: string | null
          table_name?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author: string | null
          body: string
          cover_image: string | null
          created_at: string
          excerpt: string | null
          id: string
          is_active: boolean
          published_at: string
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          body?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_active?: boolean
          published_at?: string
          slug: string
          title: string
        }
        Update: {
          author?: string | null
          body?: string
          cover_image?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          is_active?: boolean
          published_at?: string
          slug?: string
          title?: string
        }
        Relationships: []
      }
      branch_closures: {
        Row: {
          branch_id: string
          closed_on: string
          created_at: string
          id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          closed_on: string
          created_at?: string
          id?: string
          reason?: string | null
        }
        Update: {
          branch_id?: string
          closed_on?: string
          created_at?: string
          id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branch_closures_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          hours: NonNullable<Json>
          hours_confirmed: boolean
          id: string
          is_active: boolean
          map_url: string | null
          name: string
          phone: string | null
          slug: string
          sort_order: number
          town: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          hours?: NonNullable<Json>
          hours_confirmed?: boolean
          id?: string
          is_active?: boolean
          map_url?: string | null
          name: string
          phone?: string | null
          slug: string
          sort_order?: number
          town: string
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          hours?: NonNullable<Json>
          hours_confirmed?: boolean
          id?: string
          is_active?: boolean
          map_url?: string | null
          name?: string
          phone?: string | null
          slug?: string
          sort_order?: number
          town?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      collections: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_handled: boolean
          message: string
          name: string
          phone: string | null
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_handled?: boolean
          message: string
          name: string
          phone?: string | null
          subject?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_handled?: boolean
          message?: string
          name?: string
          phone?: string | null
          subject?: string | null
        }
        Relationships: []
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
        }
        Relationships: []
      }
      order_events: {
        Row: {
          created_at: string
          id: string
          note: string | null
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          order_id: string
          status: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          image: string | null
          name: string
          order_id: string
          product_id: string | null
          quantity: number
          unit_price: number
          variant_id: string | null
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          image?: string | null
          name: string
          order_id: string
          product_id?: string | null
          quantity: number
          unit_price: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Update: {
          id?: string
          image?: string | null
          name?: string
          order_id?: string
          product_id?: string | null
          quantity?: number
          unit_price?: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          access_token: string
          branch_id: string | null
          created_at: string
          customer_name: string
          delivery_address: string | null
          delivery_area: string | null
          delivery_fee: number | null
          discount: number
          email: string | null
          fulfilment: string
          id: string
          notes: string | null
          order_number: string
          payment_method: string
          payment_status: string
          phone: string
          promo_code: string | null
          status: string
          subtotal: number
          total: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          branch_id?: string | null
          created_at?: string
          customer_name: string
          delivery_address?: string | null
          delivery_area?: string | null
          delivery_fee?: number | null
          discount?: number
          email?: string | null
          fulfilment: string
          id?: string
          notes?: string | null
          order_number: string
          payment_method: string
          payment_status?: string
          phone: string
          promo_code?: string | null
          status?: string
          subtotal: number
          total: number
          user_id?: string | null
        }
        Update: {
          access_token?: string
          branch_id?: string | null
          created_at?: string
          customer_name?: string
          delivery_address?: string | null
          delivery_area?: string | null
          delivery_fee?: number | null
          discount?: number
          email?: string | null
          fulfilment?: string
          id?: string
          notes?: string | null
          order_number?: string
          payment_method?: string
          payment_status?: string
          phone?: string
          promo_code?: string | null
          status?: string
          subtotal?: number
          total?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          mpesa_checkout_request_id: string | null
          mpesa_receipt: string | null
          order_id: string
          phone: string | null
          raw: Json | null
          result_desc: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          mpesa_checkout_request_id?: string | null
          mpesa_receipt?: string | null
          order_id: string
          phone?: string | null
          raw?: Json | null
          result_desc?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          mpesa_checkout_request_id?: string | null
          mpesa_receipt?: string | null
          order_id?: string
          phone?: string | null
          raw?: Json | null
          result_desc?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_requests: {
        Row: {
          created_at: string
          email: string | null
          file_path: string
          id: string
          lens_interest: string | null
          name: string
          notes: string | null
          phone: string
          quote_amount: number | null
          reference: string
          staff_reply: string | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          file_path: string
          id?: string
          lens_interest?: string | null
          name: string
          notes?: string | null
          phone: string
          quote_amount?: number | null
          reference: string
          staff_reply?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          file_path?: string
          id?: string
          lens_interest?: string | null
          name?: string
          notes?: string | null
          phone?: string
          quote_amount?: number | null
          reference?: string
          staff_reply?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      product_variants: {
        Row: {
          color_hex: string
          color_name: string
          created_at: string
          id: string
          is_active: boolean
          product_id: string
          sku: string | null
          stock: number
        }
        ComputedFields: never
        Insert: {
          color_hex?: string
          color_name: string
          created_at?: string
          id?: string
          is_active?: boolean
          product_id: string
          sku?: string | null
          stock?: number
        }
        Update: {
          color_hex?: string
          color_name?: string
          created_at?: string
          id?: string
          is_active?: boolean
          product_id?: string
          sku?: string | null
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          bridge_width_mm: number | null
          category_id: string | null
          collection_id: string | null
          compare_at_price_kes: number | null
          created_at: string
          description: string | null
          face_shapes: string[]
          frame_material: string | null
          frame_shape: string | null
          gender: string
          id: string
          images: string[]
          is_active: boolean
          is_featured: boolean
          is_sample: boolean
          lens_width_mm: number | null
          name: string
          price_kes: number | null
          rim_type: string | null
          slug: string
          temple_length_mm: number | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          bridge_width_mm?: number | null
          category_id?: string | null
          collection_id?: string | null
          compare_at_price_kes?: number | null
          created_at?: string
          description?: string | null
          face_shapes?: string[]
          frame_material?: string | null
          frame_shape?: string | null
          gender?: string
          id?: string
          images?: string[]
          is_active?: boolean
          is_featured?: boolean
          is_sample?: boolean
          lens_width_mm?: number | null
          name: string
          price_kes?: number | null
          rim_type?: string | null
          slug: string
          temple_length_mm?: number | null
        }
        Update: {
          brand?: string | null
          bridge_width_mm?: number | null
          category_id?: string | null
          collection_id?: string | null
          compare_at_price_kes?: number | null
          created_at?: string
          description?: string | null
          face_shapes?: string[]
          frame_material?: string | null
          frame_shape?: string | null
          gender?: string
          id?: string
          images?: string[]
          is_active?: boolean
          is_featured?: boolean
          is_sample?: boolean
          lens_width_mm?: number | null
          name?: string
          price_kes?: number | null
          rim_type?: string | null
          slug?: string
          temple_length_mm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          code: string
          created_at: string
          description: string | null
          discount_type: string
          ends_at: string | null
          id: string
          is_active: boolean
          max_uses: number | null
          min_spend: number
          starts_at: string | null
          used_count: number
          value: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          discount_type?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_spend?: number
          starts_at?: string | null
          used_count?: number
          value: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_spend?: number
          starts_at?: string | null
          used_count?: number
          value?: number
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          product_id: string
          rating: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          id?: string
          product_id: string
          rating: number
          status?: string
          user_id: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          is_active: boolean
          name: string
          price_kes: number | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name: string
          price_kes?: number | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name?: string
          price_kes?: number | null
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          announcement: string | null
          appointment_cutoff_hours: number
          delivery_fee_nairobi: number | null
          delivery_fee_other: number | null
          delivery_fee_thika: number | null
          email: string | null
          facebook_url: string | null
          free_delivery_threshold: number | null
          id: number
          instagram_url: string | null
          phone: string | null
          tiktok_url: string | null
          updated_at: string
          whatsapp: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          announcement?: string | null
          appointment_cutoff_hours?: number
          delivery_fee_nairobi?: number | null
          delivery_fee_other?: number | null
          delivery_fee_thika?: number | null
          email?: string | null
          facebook_url?: string | null
          free_delivery_threshold?: number | null
          id?: number
          instagram_url?: string | null
          phone?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Update: {
          announcement?: string | null
          appointment_cutoff_hours?: number
          delivery_fee_nairobi?: number | null
          delivery_fee_other?: number | null
          delivery_fee_thika?: number | null
          email?: string | null
          facebook_url?: string | null
          free_delivery_threshold?: number | null
          id?: number
          instagram_url?: string | null
          phone?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      staff_members: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          title: string | null
          working_days: string[]
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          title?: string | null
          working_days?: string[]
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          title?: string | null
          working_days?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "staff_members_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wishlists: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      book_appointment: {
        Args: { _capacity: number; _data: Json; _exclude?: string }
        Returns: Json
      }
      create_order: { Args: { _items: Json; _order: Json }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      restock_order: { Args: { _order_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "staff" | "customer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff", "customer"],
    },
  },
} as const
