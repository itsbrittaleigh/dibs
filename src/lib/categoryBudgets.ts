import type { CategoryBudgetSnapshot } from '@/lib/budget'
import { supabase } from '@/lib/supabase'

const EFFECTIVE_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

interface RawBudgetRow {
  id: string
  effective_month: string
  category_budget_items: { category_id: string; limit_cents: number }[] | null
}

function toSnapshot(row: RawBudgetRow): CategoryBudgetSnapshot {
  const limitsByCategoryId: Record<string, number> = {}
  for (const item of row.category_budget_items ?? []) {
    limitsByCategoryId[item.category_id] = item.limit_cents
  }
  return {
    id: row.id,
    effective_month: row.effective_month,
    limitsByCategoryId,
  }
}

export async function listCategoryBudgets(): Promise<CategoryBudgetSnapshot[]> {
  const { data, error } = await supabase
    .from('category_budgets')
    .select('id, effective_month, category_budget_items(category_id, limit_cents)')
    .order('effective_month', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  return ((data ?? []) as unknown as RawBudgetRow[]).map(toSnapshot)
}

export async function saveCategoryBudgetSnapshot(
  effectiveMonth: string,
  limitsByCategoryId: Record<string, number>,
): Promise<CategoryBudgetSnapshot> {
  if (!EFFECTIVE_MONTH_RE.test(effectiveMonth)) {
    throw new Error('Effective month must be in YYYY-MM format.')
  }

  for (const limit of Object.values(limitsByCategoryId)) {
    if (!Number.isInteger(limit) || limit < 0) {
      throw new Error('All category budget limits must be non-negative amounts.')
    }
  }

  const { data: budgetRow, error: budgetError } = await supabase
    .from('category_budgets')
    .upsert({ effective_month: effectiveMonth }, { onConflict: 'user_id,effective_month' })
    .select('id, effective_month')
    .single()

  if (budgetError) {
    throw new Error(budgetError.message)
  }

  const entries = Object.entries(limitsByCategoryId)
  if (entries.length > 0) {
    const items = entries.map(([category_id, limit_cents]) => ({
      budget_id: budgetRow.id,
      category_id,
      limit_cents,
    }))

    const { error: itemsError } = await supabase
      .from('category_budget_items')
      .upsert(items, { onConflict: 'budget_id,category_id' })

    if (itemsError) {
      throw new Error(itemsError.message)
    }
  }

  return {
    id: budgetRow.id,
    effective_month: budgetRow.effective_month,
    limitsByCategoryId: { ...limitsByCategoryId },
  }
}

export async function deleteCategoryBudgetSnapshot(id: string): Promise<void> {
  const { error } = await supabase.from('category_budgets').delete().eq('id', id)
  if (error) {
    throw new Error(error.message)
  }
}
