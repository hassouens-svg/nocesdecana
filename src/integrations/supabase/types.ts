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
      activities: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string
          description: string
          id: string
          type: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          description: string
          id?: string
          type: string
          wedding_id: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          description?: string
          id?: string
          type?: string
          wedding_id?: string
        }
        Relationships: []
      }
      admins: {
        Row: {
          created_at: string
          email: string
          id: string
          user_id: string | null
        }
        ComputedFields: never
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
          paid_amount: number | null
          payment_due_date: string | null
          payment_status: string | null
          vendor_name: string | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          actual_amount?: number | null
          category: string
          created_at?: string
          estimated_amount?: number | null
          id?: string
          notes?: string | null
          paid_amount?: number | null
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
          paid_amount?: number | null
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
      cagnotte: {
        Row: {
          created_at: string
          current_amount: number | null
          description: string | null
          goal_amount: number | null
          iban: string | null
          id: string
          intro_message: string | null
          payment_button_label: string
          payment_url: string | null
          section_label: string
          show_after_rsvp: boolean
          show_on_invitation: boolean
          title: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_amount?: number | null
          description?: string | null
          goal_amount?: number | null
          iban?: string | null
          id?: string
          intro_message?: string | null
          payment_button_label?: string
          payment_url?: string | null
          section_label?: string
          show_after_rsvp?: boolean
          show_on_invitation?: boolean
          title?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          current_amount?: number | null
          description?: string | null
          goal_amount?: number | null
          iban?: string | null
          id?: string
          intro_message?: string | null
          payment_button_label?: string
          payment_url?: string | null
          section_label?: string
          show_after_rsvp?: boolean
          show_on_invitation?: boolean
          title?: string
          wedding_id?: string
        }
        Relationships: []
      }
      call_requests: {
        Row: {
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          message: string | null
          phone: string | null
          preferred_date: string
          preferred_slot: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name: string
          id?: string
          last_name: string
          message?: string | null
          phone?: string | null
          preferred_date: string
          preferred_slot: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          message?: string | null
          phone?: string | null
          preferred_date?: string
          preferred_slot?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      document_folders: {
        Row: {
          created_at: string
          format: string
          id: string
          name: string
          position: number
          updated_at: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          format?: string
          id?: string
          name: string
          position?: number
          updated_at?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          format?: string
          id?: string
          name?: string
          position?: number
          updated_at?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_folders_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      envelope_invites: {
        Row: {
          created_at: string
          id: string
          message: string | null
          style: string
          token: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          style?: string
          token?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          style?: string
          token?: string
          wedding_id?: string
        }
        Relationships: []
      }
      gallery_photos: {
        Row: {
          ai_analyzed: boolean
          ai_confidence: string | null
          ai_description: string | null
          caption: string | null
          duration_seconds: number | null
          has_couple: boolean
          id: string
          is_approved: boolean
          media_type: string
          storage_path: string
          uploaded_at: string
          uploader_name: string | null
          view_count: number
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          ai_analyzed?: boolean
          ai_confidence?: string | null
          ai_description?: string | null
          caption?: string | null
          duration_seconds?: number | null
          has_couple?: boolean
          id?: string
          is_approved?: boolean
          media_type?: string
          storage_path: string
          uploaded_at?: string
          uploader_name?: string | null
          view_count?: number
          wedding_id: string
        }
        Update: {
          ai_analyzed?: boolean
          ai_confidence?: string | null
          ai_description?: string | null
          caption?: string | null
          duration_seconds?: number | null
          has_couple?: boolean
          id?: string
          is_approved?: boolean
          media_type?: string
          storage_path?: string
          uploaded_at?: string
          uploader_name?: string | null
          view_count?: number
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
      gift_items: {
        Row: {
          created_at: string
          description: string | null
          external_url: string | null
          id: string
          image_url: string | null
          price: number | null
          reservation_note: string | null
          reserved_at: string | null
          reserved_by_name: string | null
          title: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          image_url?: string | null
          price?: number | null
          reservation_note?: string | null
          reserved_at?: string | null
          reserved_by_name?: string | null
          title: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          external_url?: string | null
          id?: string
          image_url?: string | null
          price?: number | null
          reservation_note?: string | null
          reserved_at?: string | null
          reserved_by_name?: string | null
          title?: string
          wedding_id?: string
        }
        Relationships: []
      }
      guest_roster: {
        Row: {
          created_at: string
          email: string | null
          first_name: string
          id: string
          last_name: string | null
          matched_guest_id: string | null
          phone: string | null
          rejected_guest_ids: string[]
          side: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          last_name?: string | null
          matched_guest_id?: string | null
          phone?: string | null
          rejected_guest_ids?: string[]
          side?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string | null
          matched_guest_id?: string | null
          phone?: string | null
          rejected_guest_ids?: string[]
          side?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_roster_matched_guest_id_fkey"
            columns: ["matched_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_roster_wedding_id_fkey"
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
          guest_id: string | null
          id: string
          is_approved: boolean
          is_pinned: boolean
          message: string
          name: string
          photo_url: string | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_id?: string | null
          id?: string
          is_approved?: boolean
          is_pinned?: boolean
          message: string
          name: string
          photo_url?: string | null
          wedding_id: string
        }
        Update: {
          created_at?: string
          guest_id?: string | null
          id?: string
          is_approved?: boolean
          is_pinned?: boolean
          message?: string
          name?: string
          photo_url?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guestbook_entries_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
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
          access_token: string
          answered_by_id: string | null
          checked_in: boolean
          checked_in_at: string | null
          confirmation_sent_at: string | null
          created_at: string
          dessert_choice: string | null
          dietary: string[] | null
          duplicate_reason: string | null
          email: string | null
          first_name: string
          group_type: string | null
          guest_count: number | null
          id: string
          invitation_sent: boolean
          invitation_sent_at: string | null
          invited_by_id: string | null
          is_plus_one: boolean
          last_name: string | null
          main_choice: string | null
          marital_status: string | null
          may_invite_partner: boolean
          message: string | null
          needs_review: boolean
          partner_guest_id: string | null
          personal_code: string | null
          phone: string | null
          possible_match_id: string | null
          relation: string | null
          rsvp_answers: Json | null
          rsvp_responded_at: string | null
          rsvp_status: string | null
          seat_number: number | null
          seat_number_3d: number | null
          side: string | null
          starter_choice: string | null
          table_id: string | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          answered_by_id?: string | null
          checked_in?: boolean
          checked_in_at?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          dessert_choice?: string | null
          dietary?: string[] | null
          duplicate_reason?: string | null
          email?: string | null
          first_name: string
          group_type?: string | null
          guest_count?: number | null
          id?: string
          invitation_sent?: boolean
          invitation_sent_at?: string | null
          invited_by_id?: string | null
          is_plus_one?: boolean
          last_name?: string | null
          main_choice?: string | null
          marital_status?: string | null
          may_invite_partner?: boolean
          message?: string | null
          needs_review?: boolean
          partner_guest_id?: string | null
          personal_code?: string | null
          phone?: string | null
          possible_match_id?: string | null
          relation?: string | null
          rsvp_answers?: Json | null
          rsvp_responded_at?: string | null
          rsvp_status?: string | null
          seat_number?: number | null
          seat_number_3d?: number | null
          side?: string | null
          starter_choice?: string | null
          table_id?: string | null
          wedding_id: string
        }
        Update: {
          access_token?: string
          answered_by_id?: string | null
          checked_in?: boolean
          checked_in_at?: string | null
          confirmation_sent_at?: string | null
          created_at?: string
          dessert_choice?: string | null
          dietary?: string[] | null
          duplicate_reason?: string | null
          email?: string | null
          first_name?: string
          group_type?: string | null
          guest_count?: number | null
          id?: string
          invitation_sent?: boolean
          invitation_sent_at?: string | null
          invited_by_id?: string | null
          is_plus_one?: boolean
          last_name?: string | null
          main_choice?: string | null
          marital_status?: string | null
          may_invite_partner?: boolean
          message?: string | null
          needs_review?: boolean
          partner_guest_id?: string | null
          personal_code?: string | null
          phone?: string | null
          possible_match_id?: string | null
          relation?: string | null
          rsvp_answers?: Json | null
          rsvp_responded_at?: string | null
          rsvp_status?: string | null
          seat_number?: number | null
          seat_number_3d?: number | null
          side?: string | null
          starter_choice?: string | null
          table_id?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guests_answered_by_id_fkey"
            columns: ["answered_by_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guests_invited_by_id_fkey"
            columns: ["invited_by_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guests_partner_guest_id_fkey"
            columns: ["partner_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guests_possible_match_id_fkey"
            columns: ["possible_match_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guests_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          author: string
          content: string
          created_at: string
          id: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          author: string
          content: string
          created_at?: string
          id?: string
          wedding_id: string
        }
        Update: {
          author?: string
          content?: string
          created_at?: string
          id?: string
          wedding_id?: string
        }
        Relationships: []
      }
      meeting_minutes: {
        Row: {
          attendees: string | null
          content_html: string
          created_at: string
          description: string | null
          detected_entities: Json | null
          doc_format: string
          folder_id: string | null
          id: string
          inserted_task_ids: string[] | null
          meeting_date: string | null
          mission: string | null
          pole_id: string | null
          responsible_member_id: string | null
          results_html: string | null
          title: string
          updated_at: string
          updated_by_name: string | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          attendees?: string | null
          content_html?: string
          created_at?: string
          description?: string | null
          detected_entities?: Json | null
          doc_format?: string
          folder_id?: string | null
          id?: string
          inserted_task_ids?: string[] | null
          meeting_date?: string | null
          mission?: string | null
          pole_id?: string | null
          responsible_member_id?: string | null
          results_html?: string | null
          title?: string
          updated_at?: string
          updated_by_name?: string | null
          wedding_id: string
        }
        Update: {
          attendees?: string | null
          content_html?: string
          created_at?: string
          description?: string | null
          detected_entities?: Json | null
          doc_format?: string
          folder_id?: string | null
          id?: string
          inserted_task_ids?: string[] | null
          meeting_date?: string | null
          mission?: string | null
          pole_id?: string | null
          responsible_member_id?: string | null
          results_html?: string | null
          title?: string
          updated_at?: string
          updated_by_name?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_minutes_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "document_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_minutes_pole_id_fkey"
            columns: ["pole_id"]
            isOneToOne: false
            referencedRelation: "team_poles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_minutes_responsible_member_id_fkey"
            columns: ["responsible_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_minutes_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          cocktail_items: NonNullable<Json>
          created_at: string
          cuisine_styles: string[]
          desserts: Json | null
          dietary_options: string[] | null
          display_only: boolean
          id: string
          mains: Json | null
          moment: string
          moment_description: string | null
          moment_location: string | null
          moment_time: string | null
          preview_text: string | null
          show_on_public: boolean
          starters: Json | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          cocktail_items?: NonNullable<Json>
          created_at?: string
          cuisine_styles?: string[]
          desserts?: Json | null
          dietary_options?: string[] | null
          display_only?: boolean
          id?: string
          mains?: Json | null
          moment: string
          moment_description?: string | null
          moment_location?: string | null
          moment_time?: string | null
          preview_text?: string | null
          show_on_public?: boolean
          starters?: Json | null
          wedding_id: string
        }
        Update: {
          cocktail_items?: NonNullable<Json>
          created_at?: string
          cuisine_styles?: string[]
          desserts?: Json | null
          dietary_options?: string[] | null
          display_only?: boolean
          id?: string
          mains?: Json | null
          moment?: string
          moment_description?: string | null
          moment_location?: string | null
          moment_time?: string | null
          preview_text?: string | null
          show_on_public?: boolean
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
      moodboard_items: {
        Row: {
          category: string
          created_at: string
          id: string
          image_url: string
          liked_by_p1: boolean
          liked_by_p2: boolean
          note: string | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          id?: string
          image_url: string
          liked_by_p1?: boolean
          liked_by_p2?: boolean
          note?: string | null
          wedding_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          image_url?: string
          liked_by_p1?: boolean
          liked_by_p2?: boolean
          note?: string | null
          wedding_id?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          reminders: boolean
          rsvp_received: boolean
          task_assigned: boolean
          task_updated: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          reminders?: boolean
          rsvp_received?: boolean
          task_assigned?: boolean
          task_updated?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          reminders?: boolean
          rsvp_received?: boolean
          task_assigned?: boolean
          task_updated?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plan_tables: {
        Row: {
          capacity: number
          chair_count: number | null
          created_at: string
          group_color: string | null
          group_name: string | null
          id: string
          length: number
          name: string
          notes: string | null
          position_3d: NonNullable<Json>
          position_x: number | null
          position_y: number | null
          radius: number
          rotation: number
          rotation_3d: number
          shape: string
          wedding_id: string
          width: number
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          chair_count?: number | null
          created_at?: string
          group_color?: string | null
          group_name?: string | null
          id?: string
          length?: number
          name: string
          notes?: string | null
          position_3d?: NonNullable<Json>
          position_x?: number | null
          position_y?: number | null
          radius?: number
          rotation?: number
          rotation_3d?: number
          shape?: string
          wedding_id: string
          width?: number
        }
        Update: {
          capacity?: number
          chair_count?: number | null
          created_at?: string
          group_color?: string | null
          group_name?: string | null
          id?: string
          length?: number
          name?: string
          notes?: string | null
          position_3d?: NonNullable<Json>
          position_x?: number | null
          position_y?: number | null
          radius?: number
          rotation?: number
          rotation_3d?: number
          shape?: string
          wedding_id?: string
          width?: number
        }
        Relationships: []
      }
      planner_profiles: {
        Row: {
          company: string | null
          created_at: string
          email: string
          first_name: string
          last_name: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          first_name: string
          last_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          first_name?: string
          last_name?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_config: {
        Row: {
          cgu_text: string | null
          checklist_template_enabled: boolean
          id: string
          maintenance_message: string | null
          maintenance_mode: boolean | null
          plan_limits: Json | null
          privacy_text: string | null
          signups_enabled: boolean | null
          support_email: string | null
          updated_at: string | null
          welcome_video_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          cgu_text?: string | null
          checklist_template_enabled?: boolean
          id?: string
          maintenance_message?: string | null
          maintenance_mode?: boolean | null
          plan_limits?: Json | null
          privacy_text?: string | null
          signups_enabled?: boolean | null
          support_email?: string | null
          updated_at?: string | null
          welcome_video_enabled?: boolean
        }
        Update: {
          cgu_text?: string | null
          checklist_template_enabled?: boolean
          id?: string
          maintenance_message?: string | null
          maintenance_mode?: boolean | null
          plan_limits?: Json | null
          privacy_text?: string | null
          signups_enabled?: boolean | null
          support_email?: string | null
          updated_at?: string | null
          welcome_video_enabled?: boolean
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      savings_contributions: {
        Row: {
          amount: number
          created_at: string
          id: string
          paid: boolean
          paid_at: string | null
          participant: string | null
          period_month: string
          plan_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          paid?: boolean
          paid_at?: string | null
          participant?: string | null
          period_month: string
          plan_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          paid?: boolean
          paid_at?: string | null
          participant?: string | null
          period_month?: string
          plan_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_contributions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "savings_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_plans: {
        Row: {
          created_at: string
          duration_months: number
          end_date: string
          id: string
          monthly_amount: number
          name: string
          notes: string | null
          participants: string[]
          start_date: string
          target_amount: number
          updated_at: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_months?: number
          end_date: string
          id?: string
          monthly_amount?: number
          name: string
          notes?: string | null
          participants?: string[]
          start_date: string
          target_amount?: number
          updated_at?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          duration_months?: number
          end_date?: string
          id?: string
          monthly_amount?: number
          name?: string
          notes?: string | null
          participants?: string[]
          start_date?: string
          target_amount?: number
          updated_at?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_plans_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      seating_import_drafts: {
        Row: {
          created_at: string
          filename: string | null
          id: string
          payload: NonNullable<Json>
          updated_at: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filename?: string | null
          id?: string
          payload?: NonNullable<Json>
          updated_at?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          filename?: string | null
          id?: string
          payload?: NonNullable<Json>
          updated_at?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seating_import_drafts_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      site_visits: {
        Row: {
          created_at: string
          duration_seconds: number | null
          id: string
          path: string
          referrer: string | null
          session_id: string
          updated_at: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          path: string
          referrer?: string | null
          session_id: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          id?: string
          path?: string
          referrer?: string | null
          session_id?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      souvenir_comments: {
        Row: {
          author_name: string
          content: string
          created_at: string
          id: string
          photo_id: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          content: string
          created_at?: string
          id?: string
          photo_id: string
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          photo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "souvenir_comments_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "gallery_photos"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          read: boolean
          source: string | null
          subject: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          read?: boolean
          source?: string | null
          subject?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          read?: boolean
          source?: string | null
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      task_assignees: {
        Row: {
          created_at: string
          member_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          member_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          member_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_assignees_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_assignees_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_poles: {
        Row: {
          created_at: string
          pole_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          pole_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          pole_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_poles_pole_id_fkey"
            columns: ["pole_id"]
            isOneToOne: false
            referencedRelation: "team_poles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_poles_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          budget_item_id: string | null
          category: string | null
          comment: string | null
          created_at: string
          deposit_paid: number | null
          description: string | null
          due_date: string | null
          due_time: string | null
          estimated_cost: number | null
          id: string
          member_id: string | null
          pole_id: string | null
          priority: string | null
          progress: number
          start_date: string | null
          start_time: string | null
          status: string | null
          title: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          budget_item_id?: string | null
          category?: string | null
          comment?: string | null
          created_at?: string
          deposit_paid?: number | null
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          estimated_cost?: number | null
          id?: string
          member_id?: string | null
          pole_id?: string | null
          priority?: string | null
          progress?: number
          start_date?: string | null
          start_time?: string | null
          status?: string | null
          title: string
          wedding_id: string
        }
        Update: {
          assigned_to?: string | null
          budget_item_id?: string | null
          category?: string | null
          comment?: string | null
          created_at?: string
          deposit_paid?: number | null
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          estimated_cost?: number | null
          id?: string
          member_id?: string | null
          pole_id?: string | null
          priority?: string | null
          progress?: number
          start_date?: string | null
          start_time?: string | null
          status?: string | null
          title?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_budget_item_id_fkey"
            columns: ["budget_item_id"]
            isOneToOne: false
            referencedRelation: "budget_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_pole_id_fkey"
            columns: ["pole_id"]
            isOneToOne: false
            referencedRelation: "team_poles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          email: string | null
          first_name: string
          id: string
          last_name: string | null
          phone: string | null
          pole_id: string | null
          role_label: string | null
          share_token: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          first_name: string
          id?: string
          last_name?: string | null
          phone?: string | null
          pole_id?: string | null
          role_label?: string | null
          share_token?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string | null
          phone?: string | null
          pole_id?: string | null
          role_label?: string | null
          share_token?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_pole_id_fkey"
            columns: ["pole_id"]
            isOneToOne: false
            referencedRelation: "team_poles"
            referencedColumns: ["id"]
          },
        ]
      }
      team_poles: {
        Row: {
          color: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          mission: string | null
          name: string
          position: number
          responsible_member_id: string | null
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          mission?: string | null
          name: string
          position?: number
          responsible_member_id?: string | null
          wedding_id: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          mission?: string | null
          name?: string
          position?: number
          responsible_member_id?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_poles_responsible_member_id_fkey"
            columns: ["responsible_member_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      timeline_slots: {
        Row: {
          color: string | null
          comment: string | null
          created_at: string
          description: string
          end_time: string | null
          id: string
          in_charge: string | null
          location: string | null
          position: number
          start_time: string | null
          timeline_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          comment?: string | null
          created_at?: string
          description?: string
          end_time?: string | null
          id?: string
          in_charge?: string | null
          location?: string | null
          position?: number
          start_time?: string | null
          timeline_id: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          comment?: string | null
          created_at?: string
          description?: string
          end_time?: string | null
          id?: string
          in_charge?: string | null
          location?: string | null
          position?: number
          start_time?: string | null
          timeline_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "timeline_slots_timeline_id_fkey"
            columns: ["timeline_id"]
            isOneToOne: false
            referencedRelation: "wedding_timelines"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_favorites: {
        Row: {
          contacted_at: string | null
          created_at: string
          id: string
          notes: string | null
          quote_amount: number | null
          stage: string
          updated_at: string
          vendor_id: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          contacted_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          quote_amount?: number | null
          stage?: string
          updated_at?: string
          vendor_id: string
          wedding_id: string
        }
        Update: {
          contacted_at?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          quote_amount?: number | null
          stage?: string
          updated_at?: string
          vendor_id?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_favorites_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_favorites_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_submissions: {
        Row: {
          admin_note: string | null
          approved_vendor_id: string | null
          city: string | null
          company_name: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          photos: string[]
          service_type: string | null
          status: string
          updated_at: string
          videos: string[]
          website: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          approved_vendor_id?: string | null
          city?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          photos?: string[]
          service_type?: string | null
          status?: string
          updated_at?: string
          videos?: string[]
          website?: string | null
          youtube_url?: string | null
        }
        Update: {
          admin_note?: string | null
          approved_vendor_id?: string | null
          city?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          photos?: string[]
          service_type?: string | null
          status?: string
          updated_at?: string
          videos?: string[]
          website?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vendor_submissions_approved_vendor_id_fkey"
            columns: ["approved_vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          category: string | null
          city: string | null
          company_name: string | null
          contact_email: string | null
          contact_phone: string | null
          contract_amount: number | null
          contract_url: string | null
          created_at: string
          deposit_paid: number | null
          description: string | null
          first_name: string | null
          id: string
          last_name: string | null
          latitude: number | null
          longitude: number | null
          name: string
          notes: string | null
          payment_due_date: string | null
          payment_status: string | null
          photos: string[] | null
          satisfaction: number | null
          service_type: string | null
          videos: string[] | null
          website: string | null
          wedding_id: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          city?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contract_amount?: number | null
          contract_url?: string | null
          created_at?: string
          deposit_paid?: number | null
          description?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          notes?: string | null
          payment_due_date?: string | null
          payment_status?: string | null
          photos?: string[] | null
          satisfaction?: number | null
          service_type?: string | null
          videos?: string[] | null
          website?: string | null
          wedding_id?: string | null
          youtube_url?: string | null
        }
        Update: {
          category?: string | null
          city?: string | null
          company_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          contract_amount?: number | null
          contract_url?: string | null
          created_at?: string
          deposit_paid?: number | null
          description?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          notes?: string | null
          payment_due_date?: string | null
          payment_status?: string | null
          photos?: string[] | null
          satisfaction?: number | null
          service_type?: string | null
          videos?: string[] | null
          website?: string | null
          wedding_id?: string | null
          youtube_url?: string | null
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
      wedding_collaborators: {
        Row: {
          created_at: string
          email: string
          first_name: string
          id: string
          invited_by: string | null
          last_name: string
          pole_ids: string[]
          scope: string
          user_id: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name: string
          id?: string
          invited_by?: string | null
          last_name?: string
          pole_ids?: string[]
          scope?: string
          user_id: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          invited_by?: string | null
          last_name?: string
          pole_ids?: string[]
          scope?: string
          user_id?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wedding_collaborators_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      wedding_timelines: {
        Row: {
          color: string | null
          created_at: string
          event_date: string | null
          id: string
          name: string
          position: number
          updated_at: string
          wedding_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          event_date?: string | null
          id?: string
          name: string
          position?: number
          updated_at?: string
          wedding_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          event_date?: string | null
          id?: string
          name?: string
          position?: number
          updated_at?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wedding_timelines_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      weddings: {
        Row: {
          accent_color: string | null
          accommodations: Json | null
          african_ambiance_images: NonNullable<Json>
          african_dot_text: string | null
          african_dresscode_text: string | null
          african_families_text: string | null
          african_pagne_image_url: string | null
          african_program_text: string | null
          background_color: string | null
          ceremony_address: string | null
          ceremony_gps: string | null
          ceremony_image_url: string | null
          ceremony_location: string | null
          ceremony_message: string | null
          ceremony_parking: string | null
          ceremony_time: string | null
          checkin_token: string | null
          client_label: string | null
          closing_image_url: string | null
          color_palette_text: string | null
          couple_photo_url: string | null
          created_at: string
          curtain_enabled: boolean
          curtain_style: string
          customization_completed: boolean
          customization_completed_at: string | null
          customization_step: number
          demo_expires_at: string | null
          donation_button_label: string | null
          donation_text: string | null
          donation_url: string | null
          dress_code: string | null
          effects_confetti: boolean
          effects_hearts: boolean
          effects_petals: boolean
          email: string
          envelope_card_image_url: string | null
          envelope_flap_color: string | null
          envelope_font: string | null
          envelope_intro_enabled: boolean
          envelope_message: string | null
          envelope_monogram: string | null
          envelope_names: string | null
          envelope_paper_color: string | null
          envelope_reveal: string
          envelope_seal_color: string | null
          envelope_style: string | null
          features_enabled: NonNullable<Json>
          floating_photos: string[]
          floating_photos_enabled: boolean
          font_pair: string | null
          hero_image_url: string | null
          id: string
          invitation_content: NonNullable<Json>
          invitation_gallery: string[]
          invitation_pdf_parts: Json | null
          invitation_quote: string | null
          invitation_template: string | null
          invitation_theme: NonNullable<Json>
          is_demo: boolean
          is_suspended: boolean
          is_traditional_african: boolean
          mairie_address: string | null
          mairie_date: string | null
          mairie_gps: string | null
          mairie_image_url: string | null
          mairie_location: string | null
          mairie_message: string | null
          mairie_time: string | null
          music_artist: string | null
          music_autoplay: boolean
          music_enabled: boolean
          music_loop: boolean
          music_title: string | null
          music_url: string | null
          notify_photo: boolean
          notify_rsvp: boolean
          notify_tasks: boolean
          page_password: string | null
          palette_colors: NonNullable<Json>
          palette_image_url: string | null
          partner1_email: string | null
          partner1_name: string
          partner2_email: string | null
          partner2_name: string
          photo_shape: string
          plan: string
          planner_id: string | null
          primary_color: string | null
          program_items: Json | null
          program_style: string
          reception_address: string | null
          reception_gps: string | null
          reception_image_url: string | null
          reception_location: string | null
          reception_message: string | null
          reception_parking: string | null
          reception_time: string | null
          room_3d_config: NonNullable<Json>
          room_canvas: NonNullable<Json>
          room_length: number | null
          room_shape: string | null
          room_width: number | null
          rsvp_allow_maybe: boolean
          rsvp_children_message: string | null
          rsvp_children_message_visible: boolean
          rsvp_companions_message: string | null
          rsvp_companions_message_visible: boolean
          rsvp_deadline: string | null
          rsvp_dietary_enabled: boolean
          rsvp_notices: NonNullable<Json>
          rsvp_personal_message: string | null
          rsvp_personal_only: boolean
          rsvp_questions: Json | null
          secondary_color: string | null
          section_images: NonNullable<Json>
          sections_enabled: Json | null
          slug: string
          souvenirs_cover_path: string | null
          souvenirs_public: boolean
          souvenirs_tagline: string | null
          story_chapters: NonNullable<Json>
          story_image_url: string | null
          story_text: string | null
          table_page_button_label: string | null
          table_page_button_url: string | null
          table_page_enabled: boolean
          table_page_footer_text: string | null
          table_page_message: string | null
          table_page_photo_url: string | null
          template_id: string | null
          text_color: string | null
          theme_color_query: string | null
          timezone: string
          tour_completed: boolean
          traditional_enabled: boolean
          user_id: string
          wedding_date: string | null
          welcome_message: string | null
          welcome_notes: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string | null
          accommodations?: Json | null
          african_ambiance_images?: NonNullable<Json>
          african_dot_text?: string | null
          african_dresscode_text?: string | null
          african_families_text?: string | null
          african_pagne_image_url?: string | null
          african_program_text?: string | null
          background_color?: string | null
          ceremony_address?: string | null
          ceremony_gps?: string | null
          ceremony_image_url?: string | null
          ceremony_location?: string | null
          ceremony_message?: string | null
          ceremony_parking?: string | null
          ceremony_time?: string | null
          checkin_token?: string | null
          client_label?: string | null
          closing_image_url?: string | null
          color_palette_text?: string | null
          couple_photo_url?: string | null
          created_at?: string
          curtain_enabled?: boolean
          curtain_style?: string
          customization_completed?: boolean
          customization_completed_at?: string | null
          customization_step?: number
          demo_expires_at?: string | null
          donation_button_label?: string | null
          donation_text?: string | null
          donation_url?: string | null
          dress_code?: string | null
          effects_confetti?: boolean
          effects_hearts?: boolean
          effects_petals?: boolean
          email: string
          envelope_card_image_url?: string | null
          envelope_flap_color?: string | null
          envelope_font?: string | null
          envelope_intro_enabled?: boolean
          envelope_message?: string | null
          envelope_monogram?: string | null
          envelope_names?: string | null
          envelope_paper_color?: string | null
          envelope_reveal?: string
          envelope_seal_color?: string | null
          envelope_style?: string | null
          features_enabled?: NonNullable<Json>
          floating_photos?: string[]
          floating_photos_enabled?: boolean
          font_pair?: string | null
          hero_image_url?: string | null
          id?: string
          invitation_content?: NonNullable<Json>
          invitation_gallery?: string[]
          invitation_pdf_parts?: Json | null
          invitation_quote?: string | null
          invitation_template?: string | null
          invitation_theme?: NonNullable<Json>
          is_demo?: boolean
          is_suspended?: boolean
          is_traditional_african?: boolean
          mairie_address?: string | null
          mairie_date?: string | null
          mairie_gps?: string | null
          mairie_image_url?: string | null
          mairie_location?: string | null
          mairie_message?: string | null
          mairie_time?: string | null
          music_artist?: string | null
          music_autoplay?: boolean
          music_enabled?: boolean
          music_loop?: boolean
          music_title?: string | null
          music_url?: string | null
          notify_photo?: boolean
          notify_rsvp?: boolean
          notify_tasks?: boolean
          page_password?: string | null
          palette_colors?: NonNullable<Json>
          palette_image_url?: string | null
          partner1_email?: string | null
          partner1_name: string
          partner2_email?: string | null
          partner2_name: string
          photo_shape?: string
          plan?: string
          planner_id?: string | null
          primary_color?: string | null
          program_items?: Json | null
          program_style?: string
          reception_address?: string | null
          reception_gps?: string | null
          reception_image_url?: string | null
          reception_location?: string | null
          reception_message?: string | null
          reception_parking?: string | null
          reception_time?: string | null
          room_3d_config?: NonNullable<Json>
          room_canvas?: NonNullable<Json>
          room_length?: number | null
          room_shape?: string | null
          room_width?: number | null
          rsvp_allow_maybe?: boolean
          rsvp_children_message?: string | null
          rsvp_children_message_visible?: boolean
          rsvp_companions_message?: string | null
          rsvp_companions_message_visible?: boolean
          rsvp_deadline?: string | null
          rsvp_dietary_enabled?: boolean
          rsvp_notices?: NonNullable<Json>
          rsvp_personal_message?: string | null
          rsvp_personal_only?: boolean
          rsvp_questions?: Json | null
          secondary_color?: string | null
          section_images?: NonNullable<Json>
          sections_enabled?: Json | null
          slug: string
          souvenirs_cover_path?: string | null
          souvenirs_public?: boolean
          souvenirs_tagline?: string | null
          story_chapters?: NonNullable<Json>
          story_image_url?: string | null
          story_text?: string | null
          table_page_button_label?: string | null
          table_page_button_url?: string | null
          table_page_enabled?: boolean
          table_page_footer_text?: string | null
          table_page_message?: string | null
          table_page_photo_url?: string | null
          template_id?: string | null
          text_color?: string | null
          theme_color_query?: string | null
          timezone?: string
          tour_completed?: boolean
          traditional_enabled?: boolean
          user_id: string
          wedding_date?: string | null
          welcome_message?: string | null
          welcome_notes?: string | null
        }
        Update: {
          accent_color?: string | null
          accommodations?: Json | null
          african_ambiance_images?: NonNullable<Json>
          african_dot_text?: string | null
          african_dresscode_text?: string | null
          african_families_text?: string | null
          african_pagne_image_url?: string | null
          african_program_text?: string | null
          background_color?: string | null
          ceremony_address?: string | null
          ceremony_gps?: string | null
          ceremony_image_url?: string | null
          ceremony_location?: string | null
          ceremony_message?: string | null
          ceremony_parking?: string | null
          ceremony_time?: string | null
          checkin_token?: string | null
          client_label?: string | null
          closing_image_url?: string | null
          color_palette_text?: string | null
          couple_photo_url?: string | null
          created_at?: string
          curtain_enabled?: boolean
          curtain_style?: string
          customization_completed?: boolean
          customization_completed_at?: string | null
          customization_step?: number
          demo_expires_at?: string | null
          donation_button_label?: string | null
          donation_text?: string | null
          donation_url?: string | null
          dress_code?: string | null
          effects_confetti?: boolean
          effects_hearts?: boolean
          effects_petals?: boolean
          email?: string
          envelope_card_image_url?: string | null
          envelope_flap_color?: string | null
          envelope_font?: string | null
          envelope_intro_enabled?: boolean
          envelope_message?: string | null
          envelope_monogram?: string | null
          envelope_names?: string | null
          envelope_paper_color?: string | null
          envelope_reveal?: string
          envelope_seal_color?: string | null
          envelope_style?: string | null
          features_enabled?: NonNullable<Json>
          floating_photos?: string[]
          floating_photos_enabled?: boolean
          font_pair?: string | null
          hero_image_url?: string | null
          id?: string
          invitation_content?: NonNullable<Json>
          invitation_gallery?: string[]
          invitation_pdf_parts?: Json | null
          invitation_quote?: string | null
          invitation_template?: string | null
          invitation_theme?: NonNullable<Json>
          is_demo?: boolean
          is_suspended?: boolean
          is_traditional_african?: boolean
          mairie_address?: string | null
          mairie_date?: string | null
          mairie_gps?: string | null
          mairie_image_url?: string | null
          mairie_location?: string | null
          mairie_message?: string | null
          mairie_time?: string | null
          music_artist?: string | null
          music_autoplay?: boolean
          music_enabled?: boolean
          music_loop?: boolean
          music_title?: string | null
          music_url?: string | null
          notify_photo?: boolean
          notify_rsvp?: boolean
          notify_tasks?: boolean
          page_password?: string | null
          palette_colors?: NonNullable<Json>
          palette_image_url?: string | null
          partner1_email?: string | null
          partner1_name?: string
          partner2_email?: string | null
          partner2_name?: string
          photo_shape?: string
          plan?: string
          planner_id?: string | null
          primary_color?: string | null
          program_items?: Json | null
          program_style?: string
          reception_address?: string | null
          reception_gps?: string | null
          reception_image_url?: string | null
          reception_location?: string | null
          reception_message?: string | null
          reception_parking?: string | null
          reception_time?: string | null
          room_3d_config?: NonNullable<Json>
          room_canvas?: NonNullable<Json>
          room_length?: number | null
          room_shape?: string | null
          room_width?: number | null
          rsvp_allow_maybe?: boolean
          rsvp_children_message?: string | null
          rsvp_children_message_visible?: boolean
          rsvp_companions_message?: string | null
          rsvp_companions_message_visible?: boolean
          rsvp_deadline?: string | null
          rsvp_dietary_enabled?: boolean
          rsvp_notices?: NonNullable<Json>
          rsvp_personal_message?: string | null
          rsvp_personal_only?: boolean
          rsvp_questions?: Json | null
          secondary_color?: string | null
          section_images?: NonNullable<Json>
          sections_enabled?: Json | null
          slug?: string
          souvenirs_cover_path?: string | null
          souvenirs_public?: boolean
          souvenirs_tagline?: string | null
          story_chapters?: NonNullable<Json>
          story_image_url?: string | null
          story_text?: string | null
          table_page_button_label?: string | null
          table_page_button_url?: string | null
          table_page_enabled?: boolean
          table_page_footer_text?: string | null
          table_page_message?: string | null
          table_page_photo_url?: string | null
          template_id?: string | null
          text_color?: string | null
          theme_color_query?: string | null
          timezone?: string
          tour_completed?: boolean
          traditional_enabled?: boolean
          user_id?: string
          wedding_date?: string | null
          welcome_message?: string | null
          welcome_notes?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_site_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      can_write_wedding_folder: {
        Args: { _folder: string; _user_id: string }
        Returns: boolean
      }
      checkin_guest: {
        Args: { _guest_id: string; _token: string; _value: boolean }
        Returns: undefined
      }
      collaborator_manages_pole: {
        Args: { _pole_id: string; _user_id: string; _wedding_id: string }
        Returns: boolean
      }
      collaborator_manages_task: {
        Args: { _task_id: string; _user_id: string }
        Returns: boolean
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      find_auth_user_id: { Args: { _email: string }; Returns: string }
      get_envelope_invite_by_token: { Args: { _token: string }; Returns: Json }
      get_guests_for_checkin: {
        Args: { _token: string }
        Returns: {
          access_token: string
          answered_by_id: string | null
          checked_in: boolean
          checked_in_at: string | null
          confirmation_sent_at: string | null
          created_at: string
          dessert_choice: string | null
          dietary: string[] | null
          duplicate_reason: string | null
          email: string | null
          first_name: string
          group_type: string | null
          guest_count: number | null
          id: string
          invitation_sent: boolean
          invitation_sent_at: string | null
          invited_by_id: string | null
          is_plus_one: boolean
          last_name: string | null
          main_choice: string | null
          marital_status: string | null
          may_invite_partner: boolean
          message: string | null
          needs_review: boolean
          partner_guest_id: string | null
          personal_code: string | null
          phone: string | null
          possible_match_id: string | null
          relation: string | null
          rsvp_answers: Json | null
          rsvp_responded_at: string | null
          rsvp_status: string | null
          seat_number: number | null
          seat_number_3d: number | null
          side: string | null
          starter_choice: string | null
          table_id: string | null
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "guests"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_plan_tables_for_checkin: {
        Args: { _token: string }
        Returns: {
          capacity: number
          chair_count: number | null
          created_at: string
          group_color: string | null
          group_name: string | null
          id: string
          length: number
          name: string
          notes: string | null
          position_3d: NonNullable<Json>
          position_x: number | null
          position_y: number | null
          radius: number
          rotation: number
          rotation_3d: number
          shape: string
          wedding_id: string
          width: number
        }[]
        SetofOptions: {
          from: "*"
          to: "plan_tables"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_pole_by_member_token: {
        Args: { _token: string }
        Returns: {
          color: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          mission: string | null
          name: string
          position: number
          responsible_member_id: string | null
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "team_poles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_cagnotte: {
        Args: { _wedding_id: string }
        Returns: {
          created_at: string
          current_amount: number | null
          description: string | null
          goal_amount: number | null
          iban: string | null
          id: string
          intro_message: string | null
          payment_button_label: string
          payment_url: string | null
          section_label: string
          show_after_rsvp: boolean
          show_on_invitation: boolean
          title: string
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "cagnotte"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_config: { Args: Record<PropertyKey, never>; Returns: Json }
      get_public_envelope: {
        Args: { _wedding_id: string }
        Returns: {
          message: string
          style: string
        }[]
      }
      get_public_gifts: {
        Args: { _wedding_id: string }
        Returns: {
          created_at: string
          description: string | null
          external_url: string | null
          id: string
          image_url: string | null
          price: number | null
          reservation_note: string | null
          reserved_at: string | null
          reserved_by_name: string | null
          title: string
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "gift_items"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_menus: {
        Args: { _wedding_id: string }
        Returns: {
          cocktail_items: NonNullable<Json>
          created_at: string
          cuisine_styles: string[]
          desserts: Json | null
          dietary_options: string[] | null
          display_only: boolean
          id: string
          mains: Json | null
          moment: string
          moment_description: string | null
          moment_location: string | null
          moment_time: string | null
          preview_text: string | null
          show_on_public: boolean
          starters: Json | null
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "menus"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_public_moodboard: {
        Args: { _wedding_id: string }
        Returns: {
          category: string
          id: string
          image_url: string
        }[]
      }
      get_public_souvenir_feed: {
        Args: { _limit?: number; _slug: string }
        Returns: {
          caption: string
          comment_count: number
          duration_seconds: number
          id: string
          media_type: string
          storage_path: string
          uploaded_at: string
          uploader_name: string
          view_count: number
        }[]
      }
      get_public_souvenir_wedding_by_slug: {
        Args: { _slug: string }
        Returns: {
          cover_path: string
          id: string
          partner1_name: string
          partner2_name: string
          primary_color: string
          slug: string
          tagline: string
          wedding_date: string
        }[]
      }
      get_public_souvenir_weddings: {
        Args: Record<PropertyKey, never>
        Returns: {
          cover_path: string
          id: string
          partner1_name: string
          partner2_name: string
          photo_count: number
          primary_color: string
          slug: string
          tagline: string
          wedding_date: string
        }[]
      }
      get_public_wedding: { Args: { _slug: string }; Returns: Json }
      get_task_assignees: {
        Args: { _task_id: string }
        Returns: {
          email: string
          first_name: string
          last_name: string
          member_id: string
        }[]
      }
      get_task_notify_info_by_token: {
        Args: { _task_id: string; _token: string }
        Returns: {
          member_name: string
          owner_user_id: string
          partner1_name: string
          partner2_name: string
          task_title: string
        }[]
      }
      get_task_poles_by_member_token: {
        Args: { _token: string }
        Returns: {
          pole_color: string
          pole_name: string
          task_id: string
        }[]
      }
      get_tasks_by_member_token: {
        Args: { _token: string }
        Returns: {
          assigned_to: string | null
          budget_item_id: string | null
          category: string | null
          comment: string | null
          created_at: string
          deposit_paid: number | null
          description: string | null
          due_date: string | null
          due_time: string | null
          estimated_cost: number | null
          id: string
          member_id: string | null
          pole_id: string | null
          priority: string | null
          progress: number
          start_date: string | null
          start_time: string | null
          status: string | null
          title: string
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_team_member_by_token: {
        Args: { _token: string }
        Returns: {
          created_at: string
          email: string | null
          first_name: string
          id: string
          last_name: string | null
          phone: string | null
          pole_id: string | null
          role_label: string | null
          share_token: string
          wedding_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "team_members"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_team_members_by_wedding_slug: {
        Args: { _slug: string }
        Returns: {
          email: string
          first_name: string
          id: string
          last_name: string
          pole_color: string
          pole_id: string
          pole_name: string
          share_token: string
        }[]
      }
      get_wedding_by_member_token: {
        Args: { _token: string }
        Returns: {
          id: string
          partner1_name: string
          partner2_name: string
          primary_color: string
          slug: string
          wedding_date: string
        }[]
      }
      get_wedding_for_checkin: {
        Args: { _token: string }
        Returns: {
          accent_color: string | null
          accommodations: Json | null
          african_ambiance_images: NonNullable<Json>
          african_dot_text: string | null
          african_dresscode_text: string | null
          african_families_text: string | null
          african_pagne_image_url: string | null
          african_program_text: string | null
          background_color: string | null
          ceremony_address: string | null
          ceremony_gps: string | null
          ceremony_image_url: string | null
          ceremony_location: string | null
          ceremony_message: string | null
          ceremony_parking: string | null
          ceremony_time: string | null
          checkin_token: string | null
          client_label: string | null
          closing_image_url: string | null
          color_palette_text: string | null
          couple_photo_url: string | null
          created_at: string
          curtain_enabled: boolean
          curtain_style: string
          customization_completed: boolean
          customization_completed_at: string | null
          customization_step: number
          demo_expires_at: string | null
          donation_button_label: string | null
          donation_text: string | null
          donation_url: string | null
          dress_code: string | null
          effects_confetti: boolean
          effects_hearts: boolean
          effects_petals: boolean
          email: string
          envelope_card_image_url: string | null
          envelope_flap_color: string | null
          envelope_font: string | null
          envelope_intro_enabled: boolean
          envelope_message: string | null
          envelope_monogram: string | null
          envelope_names: string | null
          envelope_paper_color: string | null
          envelope_reveal: string
          envelope_seal_color: string | null
          envelope_style: string | null
          features_enabled: NonNullable<Json>
          floating_photos: string[]
          floating_photos_enabled: boolean
          font_pair: string | null
          hero_image_url: string | null
          id: string
          invitation_content: NonNullable<Json>
          invitation_gallery: string[]
          invitation_pdf_parts: Json | null
          invitation_quote: string | null
          invitation_template: string | null
          invitation_theme: NonNullable<Json>
          is_demo: boolean
          is_suspended: boolean
          is_traditional_african: boolean
          mairie_address: string | null
          mairie_date: string | null
          mairie_gps: string | null
          mairie_image_url: string | null
          mairie_location: string | null
          mairie_message: string | null
          mairie_time: string | null
          music_artist: string | null
          music_autoplay: boolean
          music_enabled: boolean
          music_loop: boolean
          music_title: string | null
          music_url: string | null
          notify_photo: boolean
          notify_rsvp: boolean
          notify_tasks: boolean
          page_password: string | null
          palette_colors: NonNullable<Json>
          palette_image_url: string | null
          partner1_email: string | null
          partner1_name: string
          partner2_email: string | null
          partner2_name: string
          photo_shape: string
          plan: string
          planner_id: string | null
          primary_color: string | null
          program_items: Json | null
          program_style: string
          reception_address: string | null
          reception_gps: string | null
          reception_image_url: string | null
          reception_location: string | null
          reception_message: string | null
          reception_parking: string | null
          reception_time: string | null
          room_3d_config: NonNullable<Json>
          room_canvas: NonNullable<Json>
          room_length: number | null
          room_shape: string | null
          room_width: number | null
          rsvp_allow_maybe: boolean
          rsvp_children_message: string | null
          rsvp_children_message_visible: boolean
          rsvp_companions_message: string | null
          rsvp_companions_message_visible: boolean
          rsvp_deadline: string | null
          rsvp_dietary_enabled: boolean
          rsvp_notices: NonNullable<Json>
          rsvp_personal_message: string | null
          rsvp_personal_only: boolean
          rsvp_questions: Json | null
          secondary_color: string | null
          section_images: NonNullable<Json>
          sections_enabled: Json | null
          slug: string
          souvenirs_cover_path: string | null
          souvenirs_public: boolean
          souvenirs_tagline: string | null
          story_chapters: NonNullable<Json>
          story_image_url: string | null
          story_text: string | null
          table_page_button_label: string | null
          table_page_button_url: string | null
          table_page_enabled: boolean
          table_page_footer_text: string | null
          table_page_message: string | null
          table_page_photo_url: string | null
          template_id: string | null
          text_color: string | null
          theme_color_query: string | null
          timezone: string
          tour_completed: boolean
          traditional_enabled: boolean
          user_id: string
          wedding_date: string | null
          welcome_message: string | null
          welcome_notes: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "weddings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_wedding_public_by_slug: {
        Args: { _slug: string }
        Returns: {
          id: string
          partner1_name: string
          partner2_name: string
          primary_color: string
          slug: string
          wedding_date: string
        }[]
      }
      guests_clear_review: { Args: { _id: string }; Returns: undefined }
      guests_merge: {
        Args: { _source_id: string; _target_id: string }
        Returns: undefined
      }
      invitation_guest_by_token: {
        Args: { _slug: string; _token: string }
        Returns: {
          first_name: string
          id: string
          last_name: string
        }[]
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_wedding_collaborator: {
        Args: { _user_id: string; _wedding_id: string }
        Returns: boolean
      }
      is_wedding_full_collaborator: {
        Args: { _user_id: string; _wedding_id: string }
        Returns: boolean
      }
      is_wedding_member: {
        Args: { _user_id: string; _wedding_id: string }
        Returns: boolean
      }
      log_activity: {
        Args: { _description: string; _type: string; _wedding_id: string }
        Returns: undefined
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      rsvp_add_plus_ones: {
        Args: { _inviter_id: string; _people: Json; _wedding_id: string }
        Returns: undefined
      }
      rsvp_confirm_linked_partner: {
        Args: { _guest_id: string; _status: string; _wedding_id: string }
        Returns: string
      }
      rsvp_get_candidates: {
        Args: { _slug: string }
        Returns: {
          already_registered: boolean
          first_name: string
          id: string
          last_name: string
          registered_by: string
          roster_id: string
        }[]
      }
      rsvp_get_guest_summary: {
        Args: { _guest_id: string; _slug: string }
        Returns: {
          dessert_choice: string
          first_name: string
          guest_count: number
          id: string
          last_name: string
          main_choice: string
          personal_code: string
          rsvp_status: string
          starter_choice: string
          table_name: string
        }[]
      }
      rsvp_get_linked_partner: {
        Args: {
          _candidate_id: string
          _first_name: string
          _last_name: string
          _slug: string
        }
        Returns: {
          answered: boolean
          first_name: string
          id: string
          last_name: string
          registered_me: boolean
        }[]
      }
      rsvp_get_roster: {
        Args: { _slug: string }
        Returns: {
          already_registered: boolean
          first_name: string
          id: string
          last_name: string
        }[]
      }
      rsvp_link_roster: {
        Args: { _guest_id: string; _roster_id: string; _wedding_id: string }
        Returns: undefined
      }
      rsvp_new_personal_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      rsvp_norm: { Args: { _s: string }; Returns: string }
      rsvp_partner_invite_allowed: {
        Args: {
          _candidate_id: string
          _first_name: string
          _last_name: string
          _slug: string
        }
        Returns: boolean
      }
      rsvp_registered_by_name: { Args: { _guest_id: string }; Returns: string }
      rsvp_upsert_guest: {
        Args: {
          _dessert_choice: string
          _dietary: string[]
          _email: string
          _existing_id: string
          _first_name: string
          _guest_count: number
          _last_name: string
          _main_choice: string
          _message: string
          _phone: string
          _rsvp_answers: Json
          _rsvp_status: string
          _starter_choice: string
          _wedding_id: string
        }
        Returns: {
          id: string
          personal_code: string
          table_id: string
        }[]
      }
      site_visit_ping: {
        Args: { _duration: number; _id: string }
        Returns: undefined
      }
      souvenir_add_comment: {
        Args: { _content: string; _name: string; _photo_id: string }
        Returns: undefined
      }
      souvenir_add_view: { Args: { _photo_id: string }; Returns: undefined }
      souvenir_get_comments: {
        Args: { _photo_id: string }
        Returns: {
          author_name: string
          content: string
          created_at: string
          id: string
        }[]
      }
      souvenir_is_public: { Args: { _photo_id: string }; Returns: boolean }
      update_task_comment_by_token: {
        Args: { _comment: string; _task_id: string; _token: string }
        Returns: undefined
      }
      update_task_progress_by_token: {
        Args: { _progress: number; _task_id: string; _token: string }
        Returns: undefined
      }
      wedding_check_password: {
        Args: { _password: string; _slug: string }
        Returns: boolean
      }
      wedding_is_active: { Args: { _wedding_id: string }; Returns: boolean }
      wedding_requires_password: { Args: { _slug: string }; Returns: boolean }
      wedding_slug_taken: { Args: { _slug: string }; Returns: boolean }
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
    Enums: {},
  },
} as const
