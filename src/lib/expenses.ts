import { supabase } from '@/lib/supabase'
import type { Expense } from '@/types/database'

export interface ExpenseInput {
  amount_cents: number
  occurred_on: string
  category_id: string | null
  note: string
}

export async function listExpenses(): Promise<Expense[]> {
  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .order('occurred_on', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }
  return data ?? []
}

export async function createExpense(input: ExpenseInput): Promise<Expense> {
  const { data, error } = await supabase
    .from('expenses')
    .insert({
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
