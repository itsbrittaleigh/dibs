import { supabase } from '@/lib/supabase'
import type { Category } from '@/types/database'

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    throw new Error(error.message)
  }
  return data ?? []
}

export async function createCategory(name: string): Promise<Category> {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new Error('Category name cannot be empty.')
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({ name: trimmed })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error('A category with that name already exists.')
    }
    throw new Error(error.message)
  }
  return data
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) {
    if (error.code === '23503') {
      throw new Error('This category is used by existing transactions and cannot be deleted.')
    }
    throw new Error(error.message)
  }
}
