export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          address_line: string
          created_at: string
          id: string
          is_default: boolean
          label: string | null
          lat: number
          lng: number
          user_id: string
        }
        Insert: {
          address_line: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          lat: number
          lng: number
          user_id: string
        }
        Update: {
          address_line?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string | null
          lat?: number
          lng?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cashouts: {
        Row: {
          amount: number
          card_holder: string
          card_last4: string
          created_at: string
          id: string
          recipient_id: string
          recipient_type: string
          status: string
        }
        Insert: {
          amount: number
          card_holder: string
          card_last4: string
          created_at?: string
          id?: string
          recipient_id: string
          recipient_type: string
          status?: string
        }
        Update: {
          amount?: number
          card_holder?: string
          card_last4?: string
          created_at?: string
          id?: string
          recipient_id?: string
          recipient_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cashouts_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          name: string
          price: number
          restaurant_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name: string
          price: number
          restaurant_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name?: string
          price?: number
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          menu_item_id: string
          name: string
          order_id: string
          price: number
          quantity: number
        }
        Insert: {
          id?: string
          menu_item_id: string
          name: string
          order_id: string
          price: number
          quantity: number
        }
        Update: {
          id?: string
          menu_item_id?: string
          name?: string
          order_id?: string
          price?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "payout_summary"
            referencedColumns: ["order_id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          created_at: string
          customer_id: string
          delivered_at: string | null
          delivery_address_id: string | null
          delivery_address_text: string | null
          delivery_fee: number
          delivery_lat: number | null
          delivery_lng: number | null
          id: string
          restaurant_id: string
          rider_id: string | null
          special_instructions: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total_amount: number
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          customer_id: string
          delivered_at?: string | null
          delivery_address_id?: string | null
          delivery_address_text?: string | null
          delivery_fee?: number
          delivery_lat?: number | null
          delivery_lng?: number | null
          id?: string
          restaurant_id: string
          rider_id?: string | null
          special_instructions?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total_amount: number
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          customer_id?: string
          delivered_at?: string | null
          delivery_address_id?: string | null
          delivery_address_text?: string | null
          delivery_fee?: number
          delivery_lat?: number | null
          delivery_lng?: number | null
          id?: string
          restaurant_id?: string
          rider_id?: string | null
          special_instructions?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_delivery_address_id_fkey"
            columns: ["delivery_address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          gross_amount: number
          id: string
          net_amount: number
          platform_cut: number
          recipient_id: string
          recipient_type: Database["public"]["Enums"]["payout_recipient_type"]
          released_at: string
          transaction_id: string
        }
        Insert: {
          gross_amount: number
          id?: string
          net_amount: number
          platform_cut: number
          recipient_id: string
          recipient_type: Database["public"]["Enums"]["payout_recipient_type"]
          released_at?: string
          transaction_id: string
        }
        Update: {
          gross_amount?: number
          id?: string
          net_amount?: number
          platform_cut?: number
          recipient_id?: string
          recipient_type?: Database["public"]["Enums"]["payout_recipient_type"]
          released_at?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payouts_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payouts_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_earnings: {
        Row: {
          created_at: string
          delivery_commission: number
          id: string
          order_commission: number
          total: number
          transaction_id: string
        }
        Insert: {
          created_at?: string
          delivery_commission: number
          id?: string
          order_commission: number
          total: number
          transaction_id: string
        }
        Update: {
          created_at?: string
          delivery_commission?: number
          id?: string
          order_commission?: number
          total?: number
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_earnings_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          admin_warning: string | null
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          is_approved: boolean
          is_suspended: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          admin_warning?: string | null
          avatar_url?: string | null
          created_at?: string
          full_name: string
          id: string
          is_active?: boolean
          is_approved?: boolean
          is_suspended?: boolean
          phone?: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          admin_warning?: string | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          is_approved?: boolean
          is_suspended?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      reports: {
        Row: {
          admin_note: string | null
          created_at: string
          description: string | null
          id: string
          order_id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
          reporter_type: Database["public"]["Enums"]["reporter_type"]
          reviewed_at: string | null
          status: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["target_type"]
        }
        Insert: {
          admin_note?: string | null
          created_at?: string
          description?: string | null
          id?: string
          order_id: string
          reason: Database["public"]["Enums"]["report_reason"]
          reporter_id: string
          reporter_type: Database["public"]["Enums"]["reporter_type"]
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["target_type"]
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          description?: string | null
          id?: string
          order_id?: string
          reason?: Database["public"]["Enums"]["report_reason"]
          reporter_id?: string
          reporter_type?: Database["public"]["Enums"]["reporter_type"]
          reviewed_at?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_type"]
        }
        Relationships: [
          {
            foreignKeyName: "reports_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "payout_summary"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address: string
          avg_rating: number
          closing_time: string
          cover_image_url: string | null
          created_at: string
          cuisine_type: string[] | null
          description: string | null
          id: string
          is_approved: boolean
          is_open: boolean
          lat: number
          lng: number
          name: string
          opening_time: string
          owner_id: string
          total_reviews: number
        }
        Insert: {
          address: string
          avg_rating?: number
          closing_time?: string
          cover_image_url?: string | null
          created_at?: string
          cuisine_type?: string[] | null
          description?: string | null
          id?: string
          is_approved?: boolean
          is_open?: boolean
          lat: number
          lng: number
          name: string
          opening_time?: string
          owner_id: string
          total_reviews?: number
        }
        Update: {
          address?: string
          avg_rating?: number
          closing_time?: string
          cover_image_url?: string | null
          created_at?: string
          cuisine_type?: string[] | null
          description?: string | null
          id?: string
          is_approved?: boolean
          is_open?: boolean
          lat?: number
          lng?: number
          name?: string
          opening_time?: string
          owner_id?: string
          total_reviews?: number
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string
          id: string
          order_id: string
          rating: number
          restaurant_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id: string
          id?: string
          order_id: string
          rating: number
          restaurant_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          order_id?: string
          rating?: number
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "payout_summary"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_locations: {
        Row: {
          is_active: boolean
          lat: number
          lng: number
          rider_id: string
          updated_at: string
        }
        Insert: {
          is_active?: boolean
          lat: number
          lng: number
          rider_id: string
          updated_at?: string
        }
        Update: {
          is_active?: boolean
          lat?: number
          lng?: number
          rider_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rider_locations_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_id: string
          payment_method: string
          released_at: string | null
          status: Database["public"]["Enums"]["payment_status"]
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          order_id: string
          payment_method?: string
          released_at?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string
          payment_method?: string
          released_at?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "payout_summary"
            referencedColumns: ["order_id"]
          },
        ]
      }
      wallet_topups: {
        Row: {
          amount: number
          card_last4: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          amount: number
          card_last4: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          amount?: number
          card_last4?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_topups_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          id: string
          last_updated: string
          user_id: string
        }
        Insert: {
          balance?: number
          id?: string
          last_updated?: string
          user_id: string
        }
        Update: {
          balance?: number
          id?: string
          last_updated?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          full_name: string
          id: string
        }
        Relationships: []
      }
      payout_summary: {
        Row: {
          delivery_commission: number | null
          delivery_fee: number | null
          order_commission: number | null
          order_id: string | null
          platform_total: number | null
          restaurant_id: string | null
          restaurant_payout: number | null
          rider_id: string | null
          rider_payout: number | null
          subtotal: number | null
          total_amount: number | null
        }
        Insert: {
          delivery_commission?: never
          delivery_fee?: number | null
          order_commission?: never
          order_id?: string | null
          platform_total?: never
          restaurant_id?: string | null
          restaurant_payout?: never
          rider_id?: string | null
          rider_payout?: never
          subtotal?: number | null
          total_amount?: number | null
        }
        Update: {
          delivery_commission?: never
          delivery_fee?: number | null
          order_commission?: never
          order_id?: string | null
          platform_total?: never
          restaurant_id?: string | null
          restaurant_payout?: never
          rider_id?: string | null
          rider_payout?: never
          subtotal?: number | null
          total_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_delivery: { Args: { p_order_id: string }; Returns: undefined }
      advance_order: {
        Args: { p_order_id: string; p_status: Database["public"]["Enums"]["order_status"] }
        Returns: undefined
      }
      complete_delivery: { Args: { p_order_id: string }; Returns: undefined }
      is_admin: { Args: never; Returns: boolean }
      place_order: {
        Args: {
          p_address: string
          p_instructions?: string
          p_items: Json
          p_lat?: number
          p_lng?: number
          p_restaurant_id: string
        }
        Returns: string
      }
      request_cashout: {
        Args: { p_amount: number; p_card_holder: string; p_card_last4: string }
        Returns: undefined
      }
      top_up_wallet: { Args: { p_amount: number; p_card_last4: string }; Returns: undefined }
    }
    Enums: {
      order_status:
        | "pending_payment"
        | "paid"
        | "accepted"
        | "preparing"
        | "ready_for_pickup"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
      payment_status: "held" | "released" | "refunded"
      payout_recipient_type: "restaurant" | "rider"
      report_reason:
        | "wrong_items"
        | "food_quality"
        | "overcharging"
        | "fake_listing"
        | "late_delivery"
        | "rude_behaviour"
        | "food_tampered"
        | "no_show"
        | "fake_order"
        | "cod_refused"
        | "other"
      report_status: "pending" | "reviewed" | "dismissed" | "actioned"
      reporter_type: "customer" | "restaurant"
      target_type: "restaurant" | "rider" | "customer"
      user_role: "customer" | "restaurant_owner" | "rider" | "admin"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      order_status: [
        "pending_payment",
        "paid",
        "accepted",
        "preparing",
        "ready_for_pickup",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      payment_status: ["held", "released", "refunded"],
      payout_recipient_type: ["restaurant", "rider"],
      report_reason: [
        "wrong_items",
        "food_quality",
        "overcharging",
        "fake_listing",
        "late_delivery",
        "rude_behaviour",
        "food_tampered",
        "no_show",
        "fake_order",
        "cod_refused",
        "other",
      ],
      report_status: ["pending", "reviewed", "dismissed", "actioned"],
      reporter_type: ["customer", "restaurant"],
      target_type: ["restaurant", "rider", "customer"],
      user_role: ["customer", "restaurant_owner", "rider", "admin"],
    },
  },
} as const
