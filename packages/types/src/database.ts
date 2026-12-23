
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "addresses": {
                  Row: {
                    "city": string,"created_at": string,"district": string,"id": string,"is_default": boolean,"label": string,"lat": number | null,"line": string,"lng": number | null,"location": unknown,"reference": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string,"created_at"?: string,"district": string,"id"?: string,"is_default"?: boolean,"label"?: string,"lat"?: never,"line": string,"lng"?: never,"location": unknown,"reference"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "city"?: string,"created_at"?: string,"district"?: string,"id"?: string,"is_default"?: boolean,"label"?: string,"lat"?: never,"line"?: string,"lng"?: never,"location"?: unknown,"reference"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"after_data": Json | null,"before_data": Json | null,"created_at": string,"entity": string,"entity_id": string | null,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after_data"?: Json | null,"before_data"?: Json | null,"created_at"?: string,"entity": string,"entity_id"?: string | null,"id"?: never
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after_data"?: Json | null,"before_data"?: Json | null,"created_at"?: string,"entity"?: string,"entity_id"?: string | null,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "icon": string | null,"id": string,"is_active": boolean,"name": string,"parent_id": string | null,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "icon"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"parent_id"?: string | null,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "icon"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"parent_id"?: string | null,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_messages": {
                  Row: {
                    "body": string,"created_at": string,"id": number,"order_id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: never,"order_id": string,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: never,"order_id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_messages_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"commissions": {
                  Row: {
                    "amount_cents": number,"base_cents": number,"created_at": string,"id": string,"merchant_id": string,"order_id": string,"rate_bps": number,"settlement_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"base_cents": number,"created_at"?: string,"id"?: string,"merchant_id": string,"order_id": string,"rate_bps": number,"settlement_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"base_cents"?: number,"created_at"?: string,"id"?: string,"merchant_id"?: string,"order_id"?: string,"rate_bps"?: number,"settlement_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "commissions_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commissions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commissions_settlement_id_fkey"
      columns: ["settlement_id"]
isOneToOne: false
      referencedRelation: "merchant_settlements"
      referencedColumns: ["id"]
    }
                  ]
                },"coupon_redemptions": {
                  Row: {
                    "coupon_id": string,"created_at": string,"discount_cents": number,"id": string,"order_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "coupon_id": string,"created_at"?: string,"discount_cents": number,"id"?: string,"order_id": string,"user_id": string
                  }
                  Update: {
                    "coupon_id"?: string,"created_at"?: string,"discount_cents"?: number,"id"?: string,"order_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coupon_redemptions_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coupon_redemptions_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coupon_redemptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"coupons": {
                  Row: {
                    "code": string,"ends_at": string | null,"id": string,"is_active": boolean,"kind": Database["public"]['Enums']["discount_kind"],"max_discount_cents": number | null,"max_uses": number | null,"max_uses_per_user": number,"merchant_id": string | null,"min_subtotal_cents": number,"starts_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"kind": Database["public"]['Enums']["discount_kind"],"max_discount_cents"?: number | null,"max_uses"?: number | null,"max_uses_per_user"?: number,"merchant_id"?: string | null,"min_subtotal_cents"?: number,"starts_at"?: string,"value"?: number
                  }
                  Update: {
                    "code"?: string,"ends_at"?: string | null,"id"?: string,"is_active"?: boolean,"kind"?: Database["public"]['Enums']["discount_kind"],"max_discount_cents"?: number | null,"max_uses"?: number | null,"max_uses_per_user"?: number,"merchant_id"?: string | null,"min_subtotal_cents"?: number,"starts_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "coupons_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"courier_documents": {
                  Row: {
                    "courier_id": string,"created_at": string,"expires_on": string | null,"id": string,"kind": string,"rejection_reason": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["review_status"],"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "courier_id": string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"kind": string,"rejection_reason"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"storage_path": string
                  }
                  Update: {
                    "courier_id"?: string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"kind"?: string,"rejection_reason"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courier_documents_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "courier_documents_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"courier_locations": {
                  Row: {
                    "courier_id": string,"heading": number | null,"id": number,"lat": number,"lng": number,"order_id": string,"recorded_at": string,"speed_mps": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "courier_id": string,"heading"?: number | null,"id"?: never,"lat": number,"lng": number,"order_id": string,"recorded_at"?: string,"speed_mps"?: number | null
                  }
                  Update: {
                    "courier_id"?: string,"heading"?: number | null,"id"?: never,"lat"?: number,"lng"?: number,"order_id"?: string,"recorded_at"?: string,"speed_mps"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "courier_locations_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "courier_locations_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"courier_settlements": {
                  Row: {
                    "bonus_cents": number,"cash_collected_cents": number,"courier_id": string,"created_at": string,"earnings_cents": number,"id": string,"net_cents": number | null,"paid_at": string | null,"period_end": string,"period_start": string,"status": Database["public"]['Enums']["settlement_status"],"tips_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bonus_cents"?: number,"cash_collected_cents"?: number,"courier_id": string,"created_at"?: string,"earnings_cents"?: number,"id"?: string,"net_cents"?: never,"paid_at"?: string | null,"period_end": string,"period_start": string,"status"?: Database["public"]['Enums']["settlement_status"],"tips_cents"?: number
                  }
                  Update: {
                    "bonus_cents"?: number,"cash_collected_cents"?: number,"courier_id"?: string,"created_at"?: string,"earnings_cents"?: number,"id"?: string,"net_cents"?: never,"paid_at"?: string | null,"period_end"?: string,"period_start"?: string,"status"?: Database["public"]['Enums']["settlement_status"],"tips_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "courier_settlements_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    }
                  ]
                },"couriers": {
                  Row: {
                    "created_at": string,"document_number": string,"document_type": string,"photo_path": string | null,"review_note": string | null,"status": Database["public"]['Enums']["review_status"],"updated_at": string,"user_id": string,"vehicle_plate": string | null,"vehicle_type": Database["public"]['Enums']["vehicle_type"],"zone_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document_number": string,"document_type"?: string,"photo_path"?: string | null,"review_note"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string,"user_id": string,"vehicle_plate"?: string | null,"vehicle_type": Database["public"]['Enums']["vehicle_type"],"zone_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"document_number"?: string,"document_type"?: string,"photo_path"?: string | null,"review_note"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string,"user_id"?: string,"vehicle_plate"?: string | null,"vehicle_type"?: Database["public"]['Enums']["vehicle_type"],"zone_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "couriers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "couriers_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "delivery_zones"
      referencedColumns: ["id"]
    }
                  ]
                },"couriers_availability": {
                  Row: {
                    "courier_id": string,"is_online": boolean,"last_location": unknown,"last_seen_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "courier_id": string,"is_online"?: boolean,"last_location"?: unknown,"last_seen_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "courier_id"?: string,"is_online"?: boolean,"last_location"?: unknown,"last_seen_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "couriers_availability_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: true
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    }
                  ]
                },"delivery_assignments": {
                  Row: {
                    "bonus_cents": number,"courier_id": string,"distance_to_store_m": number | null,"earnings_cents": number,"expires_at": string,"id": string,"offered_at": string,"order_id": string,"responded_at": string | null,"settlement_id": string | null,"status": Database["public"]['Enums']["assignment_status"],"tip_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bonus_cents"?: number,"courier_id": string,"distance_to_store_m"?: number | null,"earnings_cents"?: number,"expires_at": string,"id"?: string,"offered_at"?: string,"order_id": string,"responded_at"?: string | null,"settlement_id"?: string | null,"status"?: Database["public"]['Enums']["assignment_status"],"tip_cents"?: number
                  }
                  Update: {
                    "bonus_cents"?: number,"courier_id"?: string,"distance_to_store_m"?: number | null,"earnings_cents"?: number,"expires_at"?: string,"id"?: string,"offered_at"?: string,"order_id"?: string,"responded_at"?: string | null,"settlement_id"?: string | null,"status"?: Database["public"]['Enums']["assignment_status"],"tip_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_assignments_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "delivery_assignments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "delivery_assignments_settlement_id_fkey"
      columns: ["settlement_id"]
isOneToOne: false
      referencedRelation: "courier_settlements"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_events": {
                  Row: {
                    "courier_id": string | null,"created_at": string,"description": string,"id": number,"kind": string,"order_id": string,"photo_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "courier_id"?: string | null,"created_at"?: string,"description"?: string,"id"?: never,"kind": string,"order_id": string,"photo_path"?: string | null
                  }
                  Update: {
                    "courier_id"?: string | null,"created_at"?: string,"description"?: string,"id"?: never,"kind"?: string,"order_id"?: string,"photo_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_events_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "delivery_events_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_rates": {
                  Row: {
                    "base_fee_cents": number,"courier_share_bps": number,"id": string,"included_m": number,"max_distance_m": number,"per_km_cents": number,"valid_from": string,"valid_until": string | null,"zone_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "base_fee_cents": number,"courier_share_bps": number,"id"?: string,"included_m"?: number,"max_distance_m": number,"per_km_cents": number,"valid_from"?: string,"valid_until"?: string | null,"zone_id"?: string | null
                  }
                  Update: {
                    "base_fee_cents"?: number,"courier_share_bps"?: number,"id"?: string,"included_m"?: number,"max_distance_m"?: number,"per_km_cents"?: number,"valid_from"?: string,"valid_until"?: string | null,"zone_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_rates_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "delivery_zones"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_zones": {
                  Row: {
                    "area": unknown,"created_at": string,"id": string,"is_active": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area": unknown,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string
                  }
                  Update: {
                    "area"?: unknown,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"merchant_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"merchant_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"merchant_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favorites_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"file_deletions": {
                  Row: {
                    "bucket_id": string,"deleted_at": string | null,"id": number,"path": string,"requested_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket_id": string,"deleted_at"?: string | null,"id"?: never,"path": string,"requested_at"?: string
                  }
                  Update: {
                    "bucket_id"?: string,"deleted_at"?: string | null,"id"?: never,"path"?: string,"requested_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"inventory": {
                  Row: {
                    "branch_id": string,"id": string,"is_available": boolean,"merchant_id": string,"product_id": string,"quantity": number | null,"updated_at": string,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"id"?: string,"is_available"?: boolean,"merchant_id": string,"product_id": string,"quantity"?: number | null,"updated_at"?: string,"variant_id"?: string | null
                  }
                  Update: {
                    "branch_id"?: string,"id"?: string,"is_available"?: boolean,"merchant_id"?: string,"product_id"?: string,"quantity"?: number | null,"updated_at"?: string,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_branch_id_merchant_id_fkey"
      columns: ["branch_id","merchant_id"]
isOneToOne: false
      referencedRelation: "merchant_branches"
      referencedColumns: ["id","merchant_id"]
    },{
      foreignKeyName: "inventory_product_id_merchant_id_fkey"
      columns: ["product_id","merchant_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","merchant_id"]
    },{
      foreignKeyName: "inventory_variant_id_product_id_fkey"
      columns: ["variant_id","product_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id","product_id"]
    }
                  ]
                },"loyalty_entries": {
                  Row: {
                    "created_at": string,"id": number,"order_id": string | null,"points": number,"reason": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"order_id"?: string | null,"points": number,"reason": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"order_id"?: string | null,"points"?: number,"reason"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "loyalty_entries_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"merchant_branches": {
                  Row: {
                    "accepts_orders": boolean,"address_line": string,"city": string,"created_at": string,"delivery_radius_m": number,"district": string,"id": string,"is_active": boolean,"lat": number | null,"lng": number | null,"location": unknown,"merchant_id": string,"name": string,"phone": string | null,"prep_time_min": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepts_orders"?: boolean,"address_line": string,"city"?: string,"created_at"?: string,"delivery_radius_m"?: number,"district": string,"id"?: string,"is_active"?: boolean,"lat"?: never,"lng"?: never,"location": unknown,"merchant_id": string,"name": string,"phone"?: string | null,"prep_time_min"?: number,"updated_at"?: string
                  }
                  Update: {
                    "accepts_orders"?: boolean,"address_line"?: string,"city"?: string,"created_at"?: string,"delivery_radius_m"?: number,"district"?: string,"id"?: string,"is_active"?: boolean,"lat"?: never,"lng"?: never,"location"?: unknown,"merchant_id"?: string,"name"?: string,"phone"?: string | null,"prep_time_min"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchant_branches_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"merchant_business_details": {
                  Row: {
                    "commission_bps": number,"contact_email": string | null,"contact_phone": string | null,"legal_name": string,"merchant_id": string,"ruc": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commission_bps": number,"contact_email"?: string | null,"contact_phone"?: string | null,"legal_name": string,"merchant_id": string,"ruc": string,"updated_at"?: string
                  }
                  Update: {
                    "commission_bps"?: number,"contact_email"?: string | null,"contact_phone"?: string | null,"legal_name"?: string,"merchant_id"?: string,"ruc"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchant_business_details_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: true
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"merchant_documents": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"merchant_id": string,"rejection_reason": string | null,"reviewed_by": string | null,"status": Database["public"]['Enums']["review_status"],"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"merchant_id": string,"rejection_reason"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"merchant_id"?: string,"rejection_reason"?: string | null,"reviewed_by"?: string | null,"status"?: Database["public"]['Enums']["review_status"],"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchant_documents_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "merchant_documents_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"merchant_hours": {
                  Row: {
                    "branch_id": string,"closes_at": string,"id": string,"opens_at": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"closes_at": string,"id"?: string,"opens_at": string,"weekday": number
                  }
                  Update: {
                    "branch_id"?: string,"closes_at"?: string,"id"?: string,"opens_at"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchant_hours_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "merchant_branches"
      referencedColumns: ["id"]
    }
                  ]
                },"merchant_members": {
                  Row: {
                    "created_at": string,"member_role": Database["public"]['Enums']["member_role"],"merchant_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"member_role"?: Database["public"]['Enums']["member_role"],"merchant_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"member_role"?: Database["public"]['Enums']["member_role"],"merchant_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchant_members_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "merchant_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"merchant_settlements": {
                  Row: {
                    "adjustments_cents": number,"commission_cents": number,"created_at": string,"gross_cents": number,"id": string,"merchant_id": string,"net_cents": number | null,"paid_at": string | null,"period_end": string,"period_start": string,"status": Database["public"]['Enums']["settlement_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "adjustments_cents"?: number,"commission_cents"?: number,"created_at"?: string,"gross_cents"?: number,"id"?: string,"merchant_id": string,"net_cents"?: never,"paid_at"?: string | null,"period_end": string,"period_start": string,"status"?: Database["public"]['Enums']["settlement_status"]
                  }
                  Update: {
                    "adjustments_cents"?: number,"commission_cents"?: number,"created_at"?: string,"gross_cents"?: number,"id"?: string,"merchant_id"?: string,"net_cents"?: never,"paid_at"?: string | null,"period_end"?: string,"period_start"?: string,"status"?: Database["public"]['Enums']["settlement_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchant_settlements_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"merchants": {
                  Row: {
                    "category_id": string,"cover_path": string | null,"created_at": string,"description": string,"id": string,"logo_path": string | null,"name": string,"review_note": string | null,"slug": string,"status": Database["public"]['Enums']["review_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"cover_path"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"logo_path"?: string | null,"name": string,"review_note"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Update: {
                    "category_id"?: string,"cover_path"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"logo_path"?: string | null,"name"?: string,"review_note"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["review_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "merchants_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"order_id": string | null,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"order_id"?: string | null,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"order_id"?: string | null,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"order_delivery_codes": {
                  Row: {
                    "code": string,"failed_attempts": number,"order_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"failed_attempts"?: number,"order_id": string
                  }
                  Update: {
                    "code"?: string,"failed_attempts"?: number,"order_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_delivery_codes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_delivery_details": {
                  Row: {
                    "address_line": string,"address_reference": string | null,"location": unknown,"order_id": string,"recipient_name": string,"recipient_phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line": string,"address_reference"?: string | null,"location": unknown,"order_id": string,"recipient_name": string,"recipient_phone": string
                  }
                  Update: {
                    "address_line"?: string,"address_reference"?: string | null,"location"?: unknown,"order_id"?: string,"recipient_name"?: string,"recipient_phone"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_delivery_details_order_id_fkey"
      columns: ["order_id"]
isOneToOne: true
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_item_addons": {
                  Row: {
                    "addon_id": string | null,"addon_name": string,"id": string,"order_item_id": string,"quantity": number,"unit_price_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "addon_id"?: string | null,"addon_name": string,"id"?: string,"order_item_id": string,"quantity": number,"unit_price_cents": number
                  }
                  Update: {
                    "addon_id"?: string | null,"addon_name"?: string,"id"?: string,"order_item_id"?: string,"quantity"?: number,"unit_price_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_item_addons_addon_id_fkey"
      columns: ["addon_id"]
isOneToOne: false
      referencedRelation: "product_addons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_item_addons_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: false
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": string,"notes": string | null,"order_id": string,"product_id": string | null,"product_name": string,"quantity": number,"unit_price_cents": number,"variant_id": string | null,"variant_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"notes"?: string | null,"order_id": string,"product_id"?: string | null,"product_name": string,"quantity": number,"unit_price_cents": number,"variant_id"?: string | null,"variant_name"?: string | null
                  }
                  Update: {
                    "id"?: string,"notes"?: string | null,"order_id"?: string,"product_id"?: string | null,"product_name"?: string,"quantity"?: number,"unit_price_cents"?: number,"variant_id"?: string | null,"variant_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "actor_capacity": string,"actor_id": string | null,"created_at": string,"from_status": Database["public"]['Enums']["order_status"] | null,"id": number,"order_id": string,"reason": string | null,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_capacity": string,"actor_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: never,"order_id": string,"reason"?: string | null,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "actor_capacity"?: string,"actor_id"?: string | null,"created_at"?: string,"from_status"?: Database["public"]['Enums']["order_status"] | null,"id"?: never,"order_id"?: string,"reason"?: string | null,"to_status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_transitions": {
                  Row: {
                    "capacity": string,"from_status": Database["public"]['Enums']["order_status"],"requires_reason": boolean,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity": string,"from_status": Database["public"]['Enums']["order_status"],"requires_reason"?: boolean,"to_status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "capacity"?: string,"from_status"?: Database["public"]['Enums']["order_status"],"requires_reason"?: boolean,"to_status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    
                  ]
                },"orders": {
                  Row: {
                    "branch_id": string,"courier_id": string | null,"currency": string,"customer_id": string,"customer_notes": string | null,"delivery_fee_cents": number,"discount_cents": number,"distance_m": number | null,"estimated_prep_min": number | null,"id": string,"idempotency_key": string,"merchant_id": string,"number": number,"payment_method": Database["public"]['Enums']["payment_method"],"payment_status": Database["public"]['Enums']["payment_status"],"placed_at": string,"service_fee_cents": number,"status": Database["public"]['Enums']["order_status"],"subtotal_cents": number,"tip_cents": number,"total_cents": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"courier_id"?: string | null,"currency"?: string,"customer_id": string,"customer_notes"?: string | null,"delivery_fee_cents": number,"discount_cents"?: number,"distance_m"?: number | null,"estimated_prep_min"?: number | null,"id"?: string,"idempotency_key": string,"merchant_id": string,"number"?: never,"payment_method": Database["public"]['Enums']["payment_method"],"payment_status"?: Database["public"]['Enums']["payment_status"],"placed_at"?: string,"service_fee_cents": number,"status"?: Database["public"]['Enums']["order_status"],"subtotal_cents": number,"tip_cents"?: number,"total_cents": number,"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string,"courier_id"?: string | null,"currency"?: string,"customer_id"?: string,"customer_notes"?: string | null,"delivery_fee_cents"?: number,"discount_cents"?: number,"distance_m"?: number | null,"estimated_prep_min"?: number | null,"id"?: string,"idempotency_key"?: string,"merchant_id"?: string,"number"?: never,"payment_method"?: Database["public"]['Enums']["payment_method"],"payment_status"?: Database["public"]['Enums']["payment_status"],"placed_at"?: string,"service_fee_cents"?: number,"status"?: Database["public"]['Enums']["order_status"],"subtotal_cents"?: number,"tip_cents"?: number,"total_cents"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_branch_id_merchant_id_fkey"
      columns: ["branch_id","merchant_id"]
isOneToOne: false
      referencedRelation: "merchant_branches"
      referencedColumns: ["id","merchant_id"]
    },{
      foreignKeyName: "orders_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_events": {
                  Row: {
                    "event_id": string,"id": number,"payload": NonNullable<Json>,"payment_id": string | null,"processed_at": string | null,"provider": string,"received_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id": string,"id"?: never,"payload": NonNullable<Json>,"payment_id"?: string | null,"processed_at"?: string | null,"provider": string,"received_at"?: string
                  }
                  Update: {
                    "event_id"?: string,"id"?: never,"payload"?: NonNullable<Json>,"payment_id"?: string | null,"processed_at"?: string | null,"provider"?: string,"received_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_events_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_cents": number,"created_at": string,"environment": string,"failure_reason": string | null,"id": string,"idempotency_key": string,"method": Database["public"]['Enums']["payment_method"],"order_id": string,"provider": string,"provider_reference": string | null,"status": Database["public"]['Enums']["payment_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"environment"?: string,"failure_reason"?: string | null,"id"?: string,"idempotency_key"?: string,"method": Database["public"]['Enums']["payment_method"],"order_id": string,"provider"?: string,"provider_reference"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"environment"?: string,"failure_reason"?: string | null,"id"?: string,"idempotency_key"?: string,"method"?: Database["public"]['Enums']["payment_method"],"order_id"?: string,"provider"?: string,"provider_reference"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"payout_accounts": {
                  Row: {
                    "account_number": string,"bank_name": string | null,"courier_id": string | null,"created_at": string,"holder_name": string,"id": string,"kind": string,"merchant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_number": string,"bank_name"?: string | null,"courier_id"?: string | null,"created_at"?: string,"holder_name": string,"id"?: string,"kind": string,"merchant_id"?: string | null
                  }
                  Update: {
                    "account_number"?: string,"bank_name"?: string | null,"courier_id"?: string | null,"created_at"?: string,"holder_name"?: string,"id"?: string,"kind"?: string,"merchant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payout_accounts_courier_id_fkey"
      columns: ["courier_id"]
isOneToOne: false
      referencedRelation: "couriers"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "payout_accounts_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_settings": {
                  Row: {
                    "description": string,"is_public": boolean,"key": string,"updated_at": string,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"is_public"?: boolean,"key": string,"updated_at"?: string,"value": NonNullable<Json>
                  }
                  Update: {
                    "description"?: string,"is_public"?: boolean,"key"?: string,"updated_at"?: string,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"product_addons": {
                  Row: {
                    "group_name": string,"id": string,"is_active": boolean,"max_quantity": number,"name": string,"price_cents": number,"product_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "group_name"?: string,"id"?: string,"is_active"?: boolean,"max_quantity"?: number,"name": string,"price_cents"?: number,"product_id": string,"sort_order"?: number
                  }
                  Update: {
                    "group_name"?: string,"id"?: string,"is_active"?: boolean,"max_quantity"?: number,"name"?: string,"price_cents"?: number,"product_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_addons_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "id": string,"is_active": boolean,"name": string,"price_cents": number,"product_id": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_active"?: boolean,"name": string,"price_cents": number,"product_id": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: string,"is_active"?: boolean,"name"?: string,"price_cents"?: number,"product_id"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"image_path": string | null,"is_active": boolean,"merchant_id": string,"name": string,"prep_time_min": number | null,"price_cents": number,"promo_price_cents": number | null,"section": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"merchant_id": string,"name": string,"prep_time_min"?: number | null,"price_cents": number,"promo_price_cents"?: number | null,"section"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"merchant_id"?: string,"name"?: string,"prep_time_min"?: number | null,"price_cents"?: number,"promo_price_cents"?: number | null,"section"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"contact_phone": string | null,"created_at": string,"full_name": string,"locale": string,"marketing_opt_in": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"full_name"?: string,"locale"?: string,"marketing_opt_in"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "avatar_path"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"full_name"?: string,"locale"?: string,"marketing_opt_in"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"promotions": {
                  Row: {
                    "ends_at": string | null,"id": string,"image_path": string | null,"is_active": boolean,"is_sponsored": boolean,"merchant_id": string | null,"sort_order": number,"starts_at": string,"subtitle": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_at"?: string | null,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"is_sponsored"?: boolean,"merchant_id"?: string | null,"sort_order"?: number,"starts_at"?: string,"subtitle"?: string,"title": string
                  }
                  Update: {
                    "ends_at"?: string | null,"id"?: string,"image_path"?: string | null,"is_active"?: boolean,"is_sponsored"?: boolean,"merchant_id"?: string | null,"sort_order"?: number,"starts_at"?: string,"subtitle"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "promotions_merchant_id_fkey"
      columns: ["merchant_id"]
isOneToOne: false
      referencedRelation: "merchants"
      referencedColumns: ["id"]
    }
                  ]
                },"push_tokens": {
                  Row: {
                    "created_at": string,"platform": string,"token": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"platform": string,"token": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"platform"?: string,"token"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"refunds": {
                  Row: {
                    "amount_cents": number,"created_at": string,"id": string,"payment_id": string,"provider_reference": string | null,"reason": string,"requested_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"id"?: string,"payment_id": string,"provider_reference"?: string | null,"reason": string,"requested_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"id"?: string,"payment_id"?: string,"provider_reference"?: string | null,"reason"?: string,"requested_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "refunds_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "refunds_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "author_id": string,"comment": string | null,"created_at": string,"id": string,"order_id": string,"rating": number,"target": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"comment"?: string | null,"created_at"?: string,"id"?: string,"order_id": string,"rating": number,"target": string
                  }
                  Update: {
                    "author_id"?: string,"comment"?: string | null,"created_at"?: string,"id"?: string,"order_id"?: string,"rating"?: number,"target"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "code": string,"description": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description"?: string,"name": string
                  }
                  Update: {
                    "code"?: string,"description"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"support_tickets": {
                  Row: {
                    "assigned_to": string | null,"created_at": string,"description": string,"id": string,"kind": string,"order_id": string | null,"resolution": string | null,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"created_at"?: string,"description": string,"id"?: string,"kind": string,"order_id"?: string | null,"resolution"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "assigned_to"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"kind"?: string,"order_id"?: string | null,"resolution"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"subject"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "support_tickets_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"role_code": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"role_code": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"role_code"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_role_code_fkey"
      columns: ["role_code"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "created_at": string,"email": string | null,"id": string,"phone": string | null,"status": Database["public"]['Enums']["account_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"id": string,"phone"?: string | null,"status"?: Database["public"]['Enums']["account_status"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["account_status"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "confirm_delivery":
{ Args: { "p_code": string,"p_order_id": string }; Returns: string
                           },
"delete_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"delete_address":
{ Args: { "p_id": string }; Returns: undefined
                           },
"register_courier":
{ Args: { "p_document_number": string,"p_document_type": string,"p_vehicle_plate"?: string,"p_vehicle_type": Database["public"]['Enums']["vehicle_type"] }; Returns: undefined
                           },
"register_merchant":
{ Args: { "p_address_line": string,"p_category_id": string,"p_contact_phone": string,"p_description"?: string,"p_district": string,"p_lat": number,"p_legal_name": string,"p_lng": number,"p_name": string,"p_ruc": string }; Returns: string
                           },
"review_account":
{ Args: { "p_id": string,"p_kind": string,"p_note"?: string,"p_status": Database["public"]['Enums']["review_status"] }; Returns: undefined
                           },
"review_document":
{ Args: { "p_approved": boolean,"p_id": string,"p_kind": string,"p_reason"?: string }; Returns: undefined
                           },
"save_address":
{ Args: { "p_district": string,"p_id"?: string,"p_is_default"?: boolean,"p_label": string,"p_lat": number,"p_line": string,"p_lng": number,"p_reference"?: string }; Returns: string
                           },
"save_branch_hours":
{ Args: { "p_branch_id": string,"p_hours": Json }; Returns: undefined
                           },
"save_courier_payout":
{ Args: { "p_account_number": string,"p_bank_name"?: string,"p_holder_name": string,"p_kind": string }; Returns: undefined
                           },
"set_user_role":
{ Args: { "p_granted": boolean,"p_role": string,"p_user": string }; Returns: undefined
                           },
"set_user_status":
{ Args: { "p_status": Database["public"]['Enums']["account_status"],"p_user": string }; Returns: undefined
                           },
"submit_courier_document":
{ Args: { "p_kind": string,"p_path": string }; Returns: string
                           },
"submit_merchant_document":
{ Args: { "p_kind": string,"p_merchant_id": string,"p_path": string }; Returns: string
                           },
"transition_order":
{ Args: { "p_order_id": string,"p_reason"?: string,"p_to": Database["public"]['Enums']["order_status"] }; Returns: {
              "branch_id": string,
"courier_id": string | null,
"currency": string,
"customer_id": string,
"customer_notes": string | null,
"delivery_fee_cents": number,
"discount_cents": number,
"distance_m": number | null,
"estimated_prep_min": number | null,
"id": string,
"idempotency_key": string,
"merchant_id": string,
"number": number,
"payment_method": Database["public"]['Enums']["payment_method"],
"payment_status": Database["public"]['Enums']["payment_status"],
"placed_at": string,
"service_fee_cents": number,
"status": Database["public"]['Enums']["order_status"],
"subtotal_cents": number,
"tip_cents": number,
"total_cents": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "orders"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "account_status": "active"|"suspended"|"deleted","assignment_status": "offered"|"accepted"|"rejected"|"expired"|"cancelled"|"completed","discount_kind": "percentage"|"fixed"|"free_delivery","member_role": "owner"|"manager"|"staff","order_status": "pending_confirmation"|"confirmed"|"preparing"|"ready_for_pickup"|"courier_assigned"|"courier_at_store"|"picked_up"|"on_the_way"|"delivered"|"cancelled","payment_method": "cash"|"card"|"yape"|"plin"|"transfer","payment_status": "pending"|"authorized"|"paid"|"failed"|"refunded","review_status": "pending"|"approved"|"rejected"|"suspended","settlement_status": "open"|"approved"|"paid"|"cancelled","ticket_status": "open"|"in_progress"|"resolved"|"closed","vehicle_type": "walking"|"bicycle"|"motorcycle"|"car"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "account_status": ["active", "suspended", "deleted"],"assignment_status": ["offered", "accepted", "rejected", "expired", "cancelled", "completed"],"discount_kind": ["percentage", "fixed", "free_delivery"],"member_role": ["owner", "manager", "staff"],"order_status": ["pending_confirmation", "confirmed", "preparing", "ready_for_pickup", "courier_assigned", "courier_at_store", "picked_up", "on_the_way", "delivered", "cancelled"],"payment_method": ["cash", "card", "yape", "plin", "transfer"],"payment_status": ["pending", "authorized", "paid", "failed", "refunded"],"review_status": ["pending", "approved", "rejected", "suspended"],"settlement_status": ["open", "approved", "paid", "cancelled"],"ticket_status": ["open", "in_progress", "resolved", "closed"],"vehicle_type": ["walking", "bicycle", "motorcycle", "car"]
          }
        }
} as const
