import type { MonthRange } from '@/lib/budget'
import { supabase } from '@/lib/supabase'
import type { BucketId, Expense, TransactionType } from '@/types/database'

export interface ExpenseInput {
  type: TransactionType
  bucket: BucketId | null
  amount_cents: number
  occurred_on: string
  category_id: string | null
  note: string
}

export async function listExpenses(monthRange?: MonthRange): Promise<Expense[]> {
  let query = supabase
    .from('expenses')
    .select('*')
    .order('occurred_on', { ascending: false })
    .order('created_at', { ascending: false })

  if (monthRange) {
    query = query.gte('occurred_on', monthRange.startDate).lte('occurred_on', monthRange.endDate)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(error.message)
  }
  return data ?? []
}

export async function createExpense(input: ExpenseInput): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      type: input.type,
      bucket: input.bucket,
      amount_cents: input.amount_cents,
      occurred_on: input.occurred_on,
      category_id: input.category_id,
      note: input.note.trim(),
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }
  return data
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .update({
      type: input.type,
      bucket: input.bucket,
      amount_cents: input.amount_cents,
      occurred_on: input.occurred_on,
      category_id: input.category_id,
      note: input.note.trim(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }
  return data
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) {
    throw new Error(error.message)
  }
}
