import {
  type BucketAllocations,
  DEFAULT_ALLOCATIONS,
  validateAllocations,
} from '@/lib/budget'
import { supabase } from '@/lib/supabase'

export async function getBucketAllocations(): Promise<BucketAllocations> {
  const { data, error } = await supabase
    .from('bucket_allocations')
    .select('needs_pct, fun_pct, future_you_pct')
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }

  if (!data) {
    return { ...DEFAULT_ALLOCATIONS }
  }

  return {
    needs: data.needs_pct,
    fun: data.fun_pct,
    future_you: data.future_you_pct,
  }
}

export async function saveBucketAllocations(
  allocations: BucketAllocations,
): Promise<BucketAllocations> {
  const validationError = validateAllocations(allocations)
  if (validationError) {
    throw new Error(validationError)
  }

  const { data, error } = await supabase
    .from('bucket_allocations')
    .upsert({
      needs_pct: allocations.needs,
      fun_pct: allocations.fun,
      future_you_pct: allocations.future_you,
    })
    .select('needs_pct, fun_pct, future_you_pct')
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return {
    needs: data.needs_pct,
    fun: data.fun_pct,
    future_you: data.future_you_pct,
  }
}
