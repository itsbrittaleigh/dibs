import * as React from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getBucketAllocations, saveBucketAllocations } from '@/lib/allocations'
import { type BucketAllocations, validateAllocations } from '@/lib/budget'
import { createCategory, deleteCategory, listCategories } from '@/lib/categories'
import type { Category } from '@/types/database'

export default function SettingsPage() {
  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [allocDraft, setAllocDraft] = React.useState<{
    needs: string
    fun: string
    future_you: string
  }>({ needs: '50', fun: '30', future_you: '20' })
  const [allocError, setAllocError] = React.useState<string | null>(null)
  const [allocSaved, setAllocSaved] = React.useState(false)
  const [savingAlloc, setSavingAlloc] = React.useState(false)

  const [catName, setCatName] = React.useState('')
  const [catError, setCatError] = React.useState<string | null>(null)
  const [creatingCategory, setCreatingCategory] = React.useState(false)
  const [deletingCategoryId, setDeletingCategoryId] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const [allocData, catData] = await Promise.all([
          getBucketAllocations(),
          listCategories(),
        ])
        if (!active) return
        setAllocDraft({
          needs: String(allocData.needs),
          fun: String(allocData.fun),
          future_you: String(allocData.future_you),
        })
        setCategories(catData)
      } catch (err) {
        if (!active) return
        setLoadError(err instanceof Error ? err.message : 'Failed to load settings.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleSaveAllocations = async (e: React.FormEvent) => {
    e.preventDefault()
    setAllocError(null)
    setAllocSaved(false)

    const parsed: BucketAllocations = {
      needs: Number(allocDraft.needs),
      fun: Number(allocDraft.fun),
      future_you: Number(allocDraft.future_you),
    }

    const validationError = validateAllocations(parsed)
    if (validationError) {
      setAllocError(validationError)
      return
    }

    setSavingAlloc(true)
    try {
      const saved = await saveBucketAllocations(parsed)
      setAllocDraft({
        needs: String(saved.needs),
        fun: String(saved.fun),
        future_you: String(saved.future_you),
      })
      setAllocSaved(true)
    } catch (err) {
      setAllocError(err instanceof Error ? err.message : 'Failed to save allocations.')
    } finally {
      setSavingAlloc(false)
    }
  }

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) return
    setCatError(null)
    setCreatingCategory(true)
    try {
      const created = await createCategory(catName)
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
      )
      setCatName('')
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to create category.')
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleDeleteCategory = async (id: string) => {
    setCatError(null)
    setDeletingCategoryId(id)
    try {
      await deleteCategory(id)
      setCategories((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to delete category.')
    } finally {
      setDeletingCategoryId(null)
    }
  }

  const draftSum =
    (Number.isFinite(Number(allocDraft.needs)) ? Number(allocDraft.needs) : 0) +
    (Number.isFinite(Number(allocDraft.fun)) ? Number(allocDraft.fun) : 0) +
    (Number.isFinite(Number(allocDraft.future_you)) ? Number(allocDraft.future_you) : 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your global bucket target allocations and expense categories.
        </p>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {loadError}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Loading settings...</p>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bucket target allocations</CardTitle>
              <CardDescription>
                Customize your target percentages for Needs, Fun, and Future you. Targets must sum
                to 100%.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveAllocations} className="space-y-4" noValidate>
                {allocError && (
                  <div
                    role="alert"
                    className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {allocError}
                  </div>
                )}

                {allocSaved && (
                  <div
                    role="status"
                    className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300"
                  >
                    Targets saved.
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="alloc-needs">Needs (%)</Label>
                    <Input
                      id="alloc-needs"
                      type="number"
                      min={0}
                      max={100}
                      value={allocDraft.needs}
                      onChange={(e) => {
                        setAllocSaved(false)
                        setAllocDraft((d) => ({ ...d, needs: e.target.value }))
                      }}
                      disabled={savingAlloc}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="alloc-fun">Fun (%)</Label>
                    <Input
                      id="alloc-fun"
                      type="number"
                      min={0}
                      max={100}
                      value={allocDraft.fun}
                      onChange={(e) => {
                        setAllocSaved(false)
                        setAllocDraft((d) => ({ ...d, fun: e.target.value }))
                      }}
                      disabled={savingAlloc}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="alloc-future">Future you (%)</Label>
                    <Input
                      id="alloc-future"
                      type="number"
                      min={0}
                      max={100}
                      value={allocDraft.future_you}
                      onChange={(e) => {
                        setAllocSaved(false)
                        setAllocDraft((d) => ({ ...d, future_you: e.target.value }))
                      }}
                      disabled={savingAlloc}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Total: <span className="font-medium text-foreground">{draftSum}%</span>
                  </p>
                  <Button type="submit" disabled={savingAlloc} className="w-full sm:w-auto">
                    {savingAlloc ? 'Saving...' : 'Save targets'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Categories</CardTitle>
              <CardDescription>
                Add or remove your personal categories. Categories in use by existing transactions
                cannot be deleted.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {catError && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {catError}
                </div>
              )}

              <form onSubmit={handleCreateCategory} className="flex gap-2">
                <Input
                  aria-label="Add category name"
                  placeholder="New category name..."
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  disabled={creatingCategory}
                />
                <Button type="submit" disabled={creatingCategory || !catName.trim()}>
                  {creatingCategory ? 'Adding...' : 'Add'}
                </Button>
              </form>

              <ul className="divide-y rounded-md border">
                {categories.length === 0 ? (
                  <li className="px-3 py-4 text-center text-sm text-muted-foreground">
                    No categories yet.
                  </li>
                ) : (
                  categories.map((cat) => (
                    <li key={cat.id} className="flex items-center justify-between px-3 py-2">
                      <span className="text-sm">{cat.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete category ${cat.name}`}
                        disabled={deletingCategoryId === cat.id}
                        onClick={() => handleDeleteCategory(cat.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </li>
                  ))
                )}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
