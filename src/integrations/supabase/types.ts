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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string
          email: string
          id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      budget_items: {
        Row: {
          actual_amount: number | null
          category: string
          created_at: string
          estimated_amount: number | null
          id: string
          notes: string | null
          payment_due_date: string | null
          payment_status: string | null
          vendor_name: string | null
          wedding_id: string
        }
        Insert: {
          actual_amount?: number | null
          category: string
          created_at?: string
          estimated_amount?: number | null
          id?: string
          notes?: string | null
          payment_due_date?: string | null
          payment_status?: string | null
          vendor_name?: string | null
          wedding_id: string
        }
        Update: {
          actual_amount?: number | null
          category?: string
          created_at?: string
          estimated_amount?: number | null
          id?: string
          notes?: string | null
          payment_due_date?: string | null
          payment_status?: string | null
          vendor_name?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_items_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      gallery_photos: {
        Row: {
          ai_analyzed: boolean
          has_couple: boolean
          id: string
          is_approved: boolean
          storage_path: string
          uploaded_at: string
          uploader_name: string | null
          wedding_id: string
        }
        Insert: {
          ai_analyzed?: boolean
          has_couple?: boolean
          id?: string
          is_approved?: boolean
          storage_path: string
          uploaded_at?: string
          uploader_name?: string | null
          wedding_id: string
        }
        Update: {
          ai_analyzed?: boolean
          has_couple?: boolean
          id?: string
          is_approved?: boolean
          storage_path?: string
          uploaded_at?: string
          uploader_name?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gallery_photos_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      guestbook_entries: {
        Row: {
          created_at: string
          id: string
          is_approved: boolean
          message: string
          name: string
          photo_url: string | null
          wedding_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_approved?: boolean
          message: string
          name: string
          photo_url?: string | null
          wedding_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_approved?: boolean
          message?: string
          name?: string
          photo_url?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guestbook_entries_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      guests: {
        Row: {
          created_at: string
          dessert_choice: string | null
          dietary: string[] | null
          email: string | null
          first_name: string
          group_type: string | null
          guest_count: number | null
          id: string
          last_name: string | null
          main_choice: string | null
          message: string | null
          phone: string | null
          rsvp_status: string | null
          side: string | null
          starter_choice: string | null
          table_id: string | null
          wedding_id: string
        }
        Insert: {
          created_at?: string
          dessert_choice?: string | null
          dietary?: string[] | null
          email?: string | null
          first_name: string
          group_type?: string | null
          guest_count?: number | null
          id?: string
          last_name?: string | null
          main_choice?: string | null
          message?: string | null
          phone?: string | null
          rsvp_status?: string | null
          side?: string | null
          starter_choice?: string | null
          table_id?: string | null
          wedding_id: string
        }
        Update: {
          created_at?: string
          dessert_choice?: string | null
          dietary?: string[] | null
          email?: string | null
          first_name?: string
          group_type?: string | null
          guest_count?: number | null
          id?: string
          last_name?: string | null
          main_choice?: string | null
          message?: string | null
          phone?: string | null
          rsvp_status?: string | null
          side?: string | null
          starter_choice?: string | null
          table_id?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guests_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          created_at: string
          desserts: Json | null
          dietary_options: string[] | null
          id: string
          mains: Json | null
          moment: string
          starters: Json | null
          wedding_id: string
        }
        Insert: {
          created_at?: string
          desserts?: Json | null
          dietary_options?: string[] | null
          id?: string
          mains?: Json | null
          moment: string
          starters?: Json | null
          wedding_id: string
        }
        Update: {
          created_at?: string
          desserts?: Json | null
          dietary_options?: string[] | null
          id?: string
          mains?: Json | null
          moment?: string
          starters?: Json | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menus_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          category: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string | null
          status: string | null
          title: string
          wedding_id: string
        }
        Insert: {
          assigned_to?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title: string
          wedding_id: string
        }
        Update: {
          assigned_to?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string | null
          status?: string | null
          title?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          contract_amount: number | null
          contract_url: string | null
          created_at: string
          deposit_paid: number | null
          id: string
          name: string
          notes: string | null
          payment_due_date: string | null
          payment_status: string | null
          satisfaction: number | null
          service_type: string | null
          wedding_id: string
        }
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          contract_amount?: number | null
          contract_url?: string | null
          created_at?: string
          deposit_paid?: number | null
          id?: string
          name: string
          notes?: string | null
          payment_due_date?: string | null
          payment_status?: string | null
          satisfaction?: number | null
          service_type?: string | null
          wedding_id: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          contract_amount?: number | null
          contract_url?: string | null
          created_at?: string
          deposit_paid?: number | null
          id?: string
          name?: string
          notes?: string | null
          payment_due_date?: string | null
          payment_status?: string | null
          satisfaction?: number | null
          service_type?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendors_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      weddings: {
        Row: {
          ceremony_address: string | null
          ceremony_location: string | null
          ceremony_time: string | null
          couple_photo_url: string | null
          created_at: string
          donation_button_label: string | null
          donation_text: string | null
          donation_url: string | null
          email: string
          font_pair: string | null
          id: string
          page_password: string | null
          partner1_name: string
          partner2_name: string
          plan: string
          primary_color: string | null
          reception_address: string | null
          reception_location: string | null
          reception_time: string | null
          rsvp_deadline: string | null
          secondary_color: string | null
          sections_enabled: Json | null
          slug: string
          story_text: string | null
          template_id: string | null
          user_id: string
          wedding_date: string | null
          welcome_message: string | null
        }
        Insert: {
          ceremony_address?: string | null
          ceremony_location?: string | null
          ceremony_time?: string | null
          couple_photo_url?: string | null
          created_at?: string
          donation_button_label?: string | null
          donation_text?: string | null
          donation_url?: string | null
          email: string
          font_pair?: string | null
          id?: string
          page_password?: string | null
          partner1_name: string
          partner2_name: string
          plan?: string
          primary_color?: string | null
          reception_address?: string | null
          reception_location?: string | null
          reception_time?: string | null
          rsvp_deadline?: string | null
          secondary_color?: string | null
          sections_enabled?: Json | null
          slug: string
          story_text?: string | null
          template_id?: string | null
          user_id: string
          wedding_date?: string | null
          welcome_message?: string | null
        }
        Update: {
          ceremony_address?: string | null
          ceremony_location?: string | null
          ceremony_time?: string | null
          couple_photo_url?: string | null
          created_at?: string
          donation_button_label?: string | null
          donation_text?: string | null
          donation_url?: string | null
          email?: string
          font_pair?: string | null
          id?: string
          page_password?: string | null
          partner1_name?: string
          partner2_name?: string
          plan?: string
          primary_color?: string | null
          reception_address?: string | null
          reception_location?: string | null
          reception_time?: string | null
          rsvp_deadline?: string | null
          secondary_color?: string | null
          sections_enabled?: Json | null
          slug?: string
          story_text?: string | null
          template_id?: string | null
          user_id?: string
          wedding_date?: string | null
          welcome_message?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
