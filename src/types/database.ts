export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          phone: string | null
          email: string
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          phone?: string | null
          email: string
          created_at?: string
        }
        Update: {
          full_name?: string
          phone?: string | null
          email?: string
        }
      }
      properties: {
        Row: {
          id: string
          owner_id: string
          slug: string
          is_active: boolean
          title: string
          description: string | null
          address: string
          city: string
          area: string | null
          size_sqm: number | null
          num_rooms: number | null
          num_rooms_closed: number | null
          num_rooms_open: number | null
          num_mattresses: number | null
          floor: number | null
          property_type: 'apartment' | 'villa' | 'private_house' | 'institution' | 'other' | null
          price_weeknight: number | null
          price_shabbat_thu: number | null
          price_shabbat_fri: number | null
          price_summer: number | null
          price_bein_hazmanim: number | null
          price_holiday: number | null
          price_custom: Json | null
          min_nights: number
          discount_nights_threshold: number | null
          discount_percent: number | null
          deposit_percent: number
          require_owner_approval: boolean
          require_approval_before_payment: boolean
          must_include_motzash: boolean
          shabbat_min_start_day: string | null
          booking_rules_notes: string | null
          active_periods: string[]
          has_pool: boolean
          has_yard: boolean
          has_balcony: boolean
          has_ac: boolean
          has_parking: boolean
          has_sukka: boolean
          has_crib: boolean
          has_trampoline: boolean
          has_playground: boolean
          has_kitchen: boolean
          has_stove: boolean
          has_oven: boolean
          has_shabbat_urn: boolean
          has_linen: boolean
          linen_extra_cost: boolean
          linen_cost_amount: number | null
          has_towels: boolean
          has_cleaning_supplies: boolean
          has_shampoo: boolean
          is_accessible: boolean
          near_synagogue: boolean
          synagogue_distance_meters: number | null
          near_public_transport: boolean
          transport_distance_meters: number | null
          near_supermarket: boolean
          supermarket_distance_meters: number | null
          private_key_instructions: string | null
          private_directions: string | null
          private_synagogue_details: string | null
          private_special_instructions: string | null
          private_map_embed_url: string | null
          checkin_time: string
          checkout_time: string
          bank_name: string | null
          bank_branch: string | null
          bank_account: string | null
          bank_account_name: string | null
          extra_info: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['properties']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['properties']['Insert']>
      }
      property_images: {
        Row: {
          id: string
          property_id: string
          url: string
          is_cover: boolean
          sort_order: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['property_images']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['property_images']['Insert']>
      }
      blocked_dates: {
        Row: {
          id: string
          property_id: string
          date: string
          reason: string | null
          booking_id: string | null
        }
        Insert: Omit<Database['public']['Tables']['blocked_dates']['Row'], 'id'>
        Update: Partial<Database['public']['Tables']['blocked_dates']['Insert']>
      }
      bookings: {
        Row: {
          id: string
          property_id: string
          tenant_name: string
          tenant_email: string
          tenant_phone: string
          tenant_id_encrypted: string
          tenant_address: string | null
          num_people: number
          checkin_date: string
          checkout_date: string
          num_nights: number
          total_price: number
          deposit_amount: number
          deposit_percent: number
          status: 'pending_approval' | 'approved' | 'contract_sent' | 'contract_signed' | 'pending_payment' | 'payment_uploaded' | 'confirmed' | 'cancelled'
          contract_pdf_url: string | null
          contract_signed_at: string | null
          deposit_receipt_url: string | null
          deposit_approved_at: string | null
          payment_method: string
          tenant_auth_code: string | null
          tenant_auth_code_expires_at: string | null
          tenant_verified: boolean
          notes: string | null
          owner_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['bookings']['Row'], 'id' | 'num_nights' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['bookings']['Insert']>
      }
      property_views: {
        Row: {
          id: string
          property_id: string
          viewed_at: string
        }
        Insert: { property_id: string }
        Update: never
      }
      messages: {
        Row: {
          id: string
          booking_id: string
          sender: 'owner' | 'system'
          content: string
          sent_at: string
        }
        Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'sent_at'>
        Update: never
      }
    }
    Functions: {
      check_availability: {
        Args: { p_property_id: string; p_checkin: string; p_checkout: string }
        Returns: boolean
      }
      block_booking_dates: {
        Args: { p_booking_id: string }
        Returns: void
      }
    }
  }
}

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Property = Database['public']['Tables']['properties']['Row']
export type PropertyImage = Database['public']['Tables']['property_images']['Row']
export type BlockedDate = Database['public']['Tables']['blocked_dates']['Row']
export type Booking = Database['public']['Tables']['bookings']['Row']
export type Message = Database['public']['Tables']['messages']['Row']
