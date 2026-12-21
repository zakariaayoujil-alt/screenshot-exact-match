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
      admin_bootstrap: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          created_at: string
          email: string
          event_id: string
          full_name: string
          id: string
          message: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          event_id: string
          full_name: string
          id?: string
          message?: string | null
          phone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          event_id?: string
          full_name?: string
          id?: string
          message?: string | null
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          description: string
          description_fr: string | null
          domain: string
          id: string
          location: string | null
          poster_url: string | null
          registration_info: string | null
          registration_info_fr: string | null
          registration_open: boolean
          slug: string
          starts_at: string | null
          status: string
          title: string
          title_fr: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          description_fr?: string | null
          domain?: string
          id?: string
          location?: string | null
          poster_url?: string | null
          registration_info?: string | null
          registration_info_fr?: string | null
          registration_open?: boolean
          slug: string
          starts_at?: string | null
          status?: string
          title: string
          title_fr?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          description_fr?: string | null
          domain?: string
          id?: string
          location?: string | null
          poster_url?: string | null
          registration_info?: string | null
          registration_info_fr?: string | null
          registration_open?: boolean
          slug?: string
          starts_at?: string | null
          status?: string
          title?: string
          title_fr?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      membership_applications: {
        Row: {
          admin_note: string | null
          age: number
          city: string
          country: string
          created_at: string
          email: string
          experience: string | null
          first_name: string
          id: string
          institution: string | null
          last_name: string
          links: string | null
          locale: string
          membership_type: string
          motivation: string
          preferred_domain: string
          reviewed_at: string | null
          reviewed_by: string | null
          skills: string
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          age: number
          city: string
          country: string
          created_at?: string
          email: string
          experience?: string | null
          first_name: string
          id?: string
          institution?: string | null
          last_name: string
          links?: string | null
          locale?: string
          membership_type: string
          motivation: string
          preferred_domain: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          skills: string
          status?: string
        }
        Update: {
          admin_note?: string | null
          age?: number
          city?: string
          country?: string
          created_at?: string
          email?: string
          experience?: string | null
          first_name?: string
          id?: string
          institution?: string | null
          last_name?: string
          links?: string | null
          locale?: string
          membership_type?: string
          motivation?: string
          preferred_domain?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          skills?: string
          status?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          color: string | null
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          size: string | null
          unit_price_mad: number
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          size?: string | null
          unit_price_mad: number
        }
        Update: {
          color?: string | null
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          size?: string | null
          unit_price_mad?: number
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
        ]
      }
      orders: {
        Row: {
          address: string
          city: string
          created_at: string
          customer_name: string
          delivery_fee_mad: number | null
          email: string | null
          id: string
          locale: string
          notes: string | null
          order_number: string
          payment_method: string
          phone: string
          status: string
          subtotal_mad: number
          total_mad: number
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          created_at?: string
          customer_name: string
          delivery_fee_mad?: number | null
          email?: string | null
          id?: string
          locale?: string
          notes?: string | null
          order_number: string
          payment_method?: string
          phone: string
          status?: string
          subtotal_mad: number
          total_mad: number
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          customer_name?: string
          delivery_fee_mad?: number | null
          email?: string | null
          id?: string
          locale?: string
          notes?: string | null
          order_number?: string
          payment_method?: string
          phone?: string
          status?: string
          subtotal_mad?: number
          total_mad?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          color: string | null
          color_fr: string | null
          color_hex: string | null
          created_at: string
          description: string
          description_fr: string | null
          group_key: string | null
          id: string
          images: string[]
          is_published: boolean
          name: string
          name_fr: string | null
          price_mad: number
          sizes: string[]
          slug: string
          sort_order: number
          stock: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          color?: string | null
          color_fr?: string | null
          color_hex?: string | null
          created_at?: string
          description?: string
          description_fr?: string | null
          group_key?: string | null
          id?: string
          images?: string[]
          is_published?: boolean
          name: string
          name_fr?: string | null
          price_mad: number
          sizes?: string[]
          slug: string
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          color?: string | null
          color_fr?: string | null
          color_hex?: string | null
          created_at?: string
          description?: string
          description_fr?: string | null
          group_key?: string | null
          id?: string
          images?: string[]
          is_published?: boolean
          name?: string
          name_fr?: string | null
          price_mad?: number
          sizes?: string[]
          slug?: string
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      publications: {
        Row: {
          body: string
          body_fr: string | null
          category: string
          cover_url: string | null
          created_at: string
          excerpt: string
          excerpt_fr: string | null
          gallery: string[]
          id: string
          published_at: string | null
          slug: string
          sort_order: number
          status: string
          title: string
          title_fr: string | null
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          body_fr?: string | null
          category: string
          cover_url?: string | null
          created_at?: string
          excerpt?: string
          excerpt_fr?: string | null
          gallery?: string[]
          id?: string
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: string
          title: string
          title_fr?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          body?: string
          body_fr?: string | null
          category?: string
          cover_url?: string | null
          created_at?: string
          excerpt?: string
          excerpt_fr?: string | null
          gallery?: string[]
          id?: string
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: string
          title?: string
          title_fr?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          contact_email: string | null
          delivery_fee_mad: number | null
          id: boolean
          instagram_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          delivery_fee_mad?: number | null
          id?: boolean
          instagram_url?: string | null
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          delivery_fee_mad?: number | null
          id?: boolean
          instagram_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      submissions: {
        Row: {
          admin_note: string | null
          category: string
          created_at: string
          description: string
          email: string
          file_name: string | null
          file_path: string | null
          file_type: string | null
          id: string
          locale: string
          name: string
          publication_id: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          category: string
          created_at?: string
          description: string
          email: string
          file_name?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          locale?: string
          name: string
          publication_id?: string | null
          status?: string
          title: string
        }
        Update: {
          admin_note?: string | null
          category?: string
          created_at?: string
          description?: string
          email?: string
          file_name?: string | null
          file_path?: string | null
          file_type?: string | null
          id?: string
          locale?: string
          name?: string
          publication_id?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_publication_id_fkey"
            columns: ["publication_id"]
            isOneToOne: false
            referencedRelation: "publications"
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_system_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      can_manage_event: { Args: { _domain: string }; Returns: boolean }
      can_manage_event_id: { Args: { _event_id: string }; Returns: boolean }
      can_manage_publication: { Args: { _category: string }; Returns: boolean }
      event_accepts_registration: {
        Args: { _event_id: string }
        Returns: boolean
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_order: { Args: { _customer: Json; _items: Json }; Returns: Json }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "theatre_manager"
        | "music_manager"
        | "store_manager"
        | "media_editor"
        | "application_manager"
        | "technical_maintainer"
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
      app_role: [
        "super_admin",
        "theatre_manager",
        "music_manager",
        "store_manager",
        "media_editor",
        "application_manager",
        "technical_maintainer",
      ],
    },
  },
} as const
