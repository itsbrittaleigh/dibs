export type TransactionType = 'expense' | 'income'
export type BucketId = 'needs' | 'fun' | 'future_you'

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string
          user_id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          created_at?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          id: string
          user_id: string
          category_id: string | null
          type: TransactionType
          bucket: BucketId | null
          amount_cents: number
          occurred_on: string
          note: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          category_id?: string | null
          type?: TransactionType
          bucket?: BucketId | null
          amount_cents: number
          occurred_on?: string
          note?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          category_id?: string | null
          type?: TransactionType
          bucket?: BucketId | null
          amount_cents?: number
          occurred_on?: string
          note?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'expenses_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      bucket_allocations: {
        Row: {
          user_id: string
          needs_pct: number
          fun_pct: number
          future_you_pct: number
          updated_at: string
        }
        Insert: {
          user_id?: string
          needs_pct?: number
          fun_pct?: number
          future_you_pct?: number
          updated_at?: string
        }
        Update: {
          user_id?: string
          needs_pct?: number
          fun_pct?: number
          future_you_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

export type Category = Database['public']['Tables']['categories']['Row']
export type Expense = Database['public']['Tables']['expenses']['Row']
export type BucketAllocation = Database['public']['Tables']['bucket_allocations']['Row']
