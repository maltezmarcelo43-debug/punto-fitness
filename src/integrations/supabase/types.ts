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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      brands: {
        Row: {
          created_at: string
          description: string | null
          id: string
          logo_scale: number
          logo_url: string | null
          name: string
          published: boolean
          sort_order: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          logo_scale?: number
          logo_url?: string | null
          name: string
          published?: boolean
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          logo_scale?: number
          logo_url?: string | null
          name?: string
          published?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_id: string | null
          published: boolean
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          published?: boolean
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          published?: boolean
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_channels: {
        Row: {
          enabled: boolean
          key: string
          sort_order: number
          value: string
        }
        Insert: {
          enabled?: boolean
          key: string
          sort_order?: number
          value?: string
        }
        Update: {
          enabled?: boolean
          key?: string
          sort_order?: number
          value?: string
        }
        Relationships: []
      }
      customer_addresses: {
        Row: {
          address: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          municipality: string
          phone: string
          recipient: string
          reference: string
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          is_default?: boolean
          label: string
          municipality: string
          phone: string
          recipient: string
          reference?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          municipality?: string
          phone?: string
          recipient?: string
          reference?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_accounts: {
        Row: {
          balance: number
          carry: number
          lifetime_earned: number
          reserved: number
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          carry?: number
          lifetime_earned?: number
          reserved?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          carry?: number
          lifetime_earned?: number
          reserved?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_ledger: {
        Row: {
          actor: string | null
          amount: number
          carry_after: number | null
          created_at: string
          id: string
          kind: string
          order_id: string
          points: number
          user_id: string
        }
        Insert: {
          actor?: string | null
          amount?: number
          carry_after?: number | null
          created_at?: string
          id?: string
          kind: string
          order_id: string
          points: number
          user_id: string
        }
        Update: {
          actor?: string | null
          amount?: number
          carry_after?: number | null
          created_at?: string
          id?: string
          kind?: string
          order_id?: string
          points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_ledger_order_id_fkey"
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
          line_total: number
          order_id: string
          product_name: string
          quantity: number
          unit_price: number
          variant_id: string | null
          variant_label: string
        }
        Insert: {
          id?: string
          line_total: number
          order_id: string
          product_name: string
          quantity: number
          unit_price: number
          variant_id?: string | null
          variant_label: string
        }
        Update: {
          id?: string
          line_total?: number
          order_id?: string
          product_name?: string
          quantity?: number
          unit_price?: number
          variant_id?: string | null
          variant_label?: string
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
          address: string
          cancelled_at: string | null
          closed_at: string | null
          closed_by: string | null
          code: string
          contact_method: string
          created_at: string
          customer_name: string
          dedupe_hash: string | null
          email: string | null
          id: string
          linked_at: string | null
          linked_by: string | null
          municipality: string
          notes: string | null
          phone: string
          points_discount: number
          points_earned: number | null
          points_redeemed: number
          shipping_note: string
          status: string
          subtotal: number
          user_id: string | null
        }
        Insert: {
          address: string
          cancelled_at?: string | null
          closed_at?: string | null
          closed_by?: string | null
          code: string
          contact_method: string
          created_at?: string
          customer_name: string
          dedupe_hash?: string | null
          email?: string | null
          id?: string
          linked_at?: string | null
          linked_by?: string | null
          municipality: string
          notes?: string | null
          phone: string
          points_discount?: number
          points_earned?: number | null
          points_redeemed?: number
          shipping_note?: string
          status?: string
          subtotal: number
          user_id?: string | null
        }
        Update: {
          address?: string
          cancelled_at?: string | null
          closed_at?: string | null
          closed_by?: string | null
          code?: string
          contact_method?: string
          created_at?: string
          customer_name?: string
          dedupe_hash?: string | null
          email?: string | null
          id?: string
          linked_at?: string | null
          linked_by?: string | null
          municipality?: string
          notes?: string | null
          phone?: string
          points_discount?: number
          points_earned?: number | null
          points_redeemed?: number
          shipping_note?: string
          status?: string
          subtotal?: number
          user_id?: string | null
        }
        Relationships: []
      }
      product_variants: {
        Row: {
          active: boolean
          id: string
          label: string
          price: number
          product_id: string
          sku: string | null
          sort_order: number
          stock: number | null
        }
        Insert: {
          active?: boolean
          id?: string
          label: string
          price: number
          product_id: string
          sku?: string | null
          sort_order?: number
          stock?: number | null
        }
        Update: {
          active?: boolean
          id?: string
          label?: string
          price?: number
          product_id?: string
          sku?: string | null
          sort_order?: number
          stock?: number | null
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
          brand_id: string | null
          category_id: string | null
          created_at: string
          description: string | null
          featured: boolean
          gallery: Json
          id: string
          image_url: string | null
          name: string
          published: boolean
          slug: string
          sort_order: number
          subcategory_id: string | null
          updated_at: string
        }
        Insert: {
          brand_id?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          gallery?: Json
          id?: string
          image_url?: string | null
          name: string
          published?: boolean
          slug: string
          sort_order?: number
          subcategory_id?: string | null
          updated_at?: string
        }
        Update: {
          brand_id?: string | null
          category_id?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          gallery?: Json
          id?: string
          image_url?: string | null
          name?: string
          published?: boolean
          slug?: string
          sort_order?: number
          subcategory_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          key: string
          value: Json
        }
        Insert: {
          key: string
          value: Json
        }
        Update: {
          key?: string
          value?: Json
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _place_order_core: {
        Args: {
          _address: string
          _contact_method: string
          _customer_name: string
          _email: string
          _items: Json
          _municipality: string
          _notes: string
          _phone: string
          _user_id: string
        }
        Returns: Json
      }
      admin_cancel_order: { Args: { _order_id: string }; Returns: Json }
      admin_close_sale: { Args: { _order_id: string }; Returns: Json }
      admin_exists: { Args: never; Returns: boolean }
      admin_link_order_account: {
        Args: { _email: string; _order_id: string }
        Returns: Json
      }
      can_claim_admin: { Args: never; Returns: boolean }
      claim_first_admin: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_loyalty: { Args: never; Returns: Json }
      place_member_order: {
        Args: {
          _address: string
          _contact_method: string
          _customer_name: string
          _email: string
          _items: Json
          _municipality: string
          _notes: string
          _phone: string
          _redeem_points: number
        }
        Returns: Json
      }
      place_order: {
        Args: {
          _address: string
          _contact_method: string
          _customer_name: string
          _email: string
          _items: Json
          _municipality: string
          _notes: string
          _phone: string
        }
        Returns: Json
      }
      save_admin_product: {
        Args: { _product: Json; _variants: Json }
        Returns: string
      }
      save_customer_address: {
        Args: {
          _address: string
          _id: string
          _is_default: boolean
          _label: string
          _municipality: string
          _phone: string
          _recipient: string
          _reference: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
