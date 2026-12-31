import * as React from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getBucketAllocations, saveBucketAllocations } from '@/lib/allocations'
import {
  type BucketAllocations,
  type CategoryBudgetSnapshot,
  formatMonthKey,
  getCurrentMonthKey,
  resolveActiveBudget,
  validateAllocations,
} from '@/lib/budget'
import { createCategory, deleteCategory, listCategories } from '@/lib/categories'
import {
  deleteCategoryBudgetSnapshot,
  listCategoryBudgets,
  saveCategoryBudgetSnapshot,
} from '@/lib/categoryBudgets'
import { centsToInputValue, formatCents, parseNonNegativeAmountToCents } from '@/lib/currency'
import type { Category } from '@/types/database'

type SettingsSection = 'allocations' | 'categories' | 'budgets'

const SETTINGS_SECTIONS: readonly { id: SettingsSection; label: string }[] = [
  { id: 'allocations', label: 'Bucket target allocations' },
  { id: 'categories', label: 'Categories' },
  { id: 'budgets', label: 'Category budgets' },
]

const MONTH_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

function parseMonthKeyInput(value: string): { year: number; month: number } | null {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]) }
}

function buildBudgetDraft(
  categories: Category[],
  snapshots: CategoryBudgetSnapshot[],
  effectiveMonth: string,
): Record<string, string> {
  const parsed = parseMonthKeyInput(effectiveMonth)
  const active = parsed ? resolveActiveBudget(snapshots, parsed) : null
  const draft: Record<string, string> = {}
  for (const cat of categories) {
    draft[cat.id] = centsToInputValue(active?.limitsByCategoryId[cat.id] ?? 0)
  }
  return draft
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = React.useState<SettingsSection>('allocations')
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

  const [budgetSnapshots, setBudgetSnapshots] = React.useState<CategoryBudgetSnapshot[]>([])
  const [effectiveMonth, setEffectiveMonth] = React.useState<string>(() =>
    formatMonthKey(getCurrentMonthKey()),
  )
  const [budgetDraft, setBudgetDraft] = React.useState<Record<string, string>>({})
  const [budgetError, setBudgetError] = React.useState<string | null>(null)
  const [budgetSaved, setBudgetSaved] = React.useState(false)
  const [savingBudget, setSavingBudget] = React.useState(false)
  const [deletingBudgetId, setDeletingBudgetId] = React.useState<string | null>(null)
  const [expandedBudgetIds, setExpandedBudgetIds] = React.useState<Record<string, boolean>>({})

  React.useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const [allocData, catData, budgetData] = await Promise.all([
          getBucketAllocations(),
          listCategories(),
          listCategoryBudgets(),
        ])
        if (!active) return
        setAllocDraft({
          needs: String(allocData.needs),
          fun: String(allocData.fun),
          future_you: String(allocData.future_you),
        })
        setCategories(catData)
        setBudgetSnapshots(budgetData)
        setBudgetDraft(buildBudgetDraft(catData, budgetData, formatMonthKey(getCurrentMonthKey())))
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
      setBudgetDraft((prev) => ({ ...prev, [created.id]: '0.00' }))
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
      setBudgetDraft((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Failed to delete category.')
    } finally {
      setDeletingCategoryId(null)
    }
  }

  const handleEffectiveMonthChange = (nextMonth: string) => {
    setEffectiveMonth(nextMonth)
    setBudgetError(null)
    setBudgetSaved(false)
    if (parseMonthKeyInput(nextMonth)) {
      setBudgetDraft(buildBudgetDraft(categories, budgetSnapshots, nextMonth))
    }
  }

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    setBudgetError(null)
    setBudgetSaved(false)

    if (!parseMonthKeyInput(effectiveMonth)) {
      setBudgetError('Select a valid effective month (YYYY-MM).')
      return
    }

    const limitsByCategoryId: Record<string, number> = {}
    for (const cat of categories) {
      const raw = budgetDraft[cat.id] ?? '0'
      const cents = parseNonNegativeAmountToCents(raw)
      if (cents === null) {
        setBudgetError(`Enter a valid non-negative dollar amount for ${cat.name}.`)
        return
      }
      limitsByCategoryId[cat.id] = cents
    }

    setSavingBudget(true)
    try {
      const saved = await saveCategoryBudgetSnapshot(effectiveMonth, limitsByCategoryId)
      const nextSnapshots = [
        saved,
        ...budgetSnapshots.filter((s) => s.effective_month !== saved.effective_month),
      ].sort((a, b) => b.effective_month.localeCompare(a.effective_month))
      setBudgetSnapshots(nextSnapshots)
      setBudgetDraft(buildBudgetDraft(categories, nextSnapshots, effectiveMonth))
      setBudgetSaved(true)
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'Failed to save budget snapshot.')
    } finally {
      setSavingBudget(false)
    }
  }

  const handleDeleteBudgetSnapshot = async (id: string) => {
    setBudgetError(null)
    setBudgetSaved(false)
    setDeletingBudgetId(id)
    try {
      await deleteCategoryBudgetSnapshot(id)
      const nextSnapshots = budgetSnapshots.filter((s) => s.id !== id)
      setBudgetSnapshots(nextSnapshots)
      setBudgetDraft(buildBudgetDraft(categories, nextSnapshots, effectiveMonth))
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'Failed to delete budget snapshot.')
    } finally {
      setDeletingBudgetId(null)
    }
  }

  const draftBudgetTotalCents = categories.reduce((sum, cat) => {
    const cents = parseNonNegativeAmountToCents(budgetDraft[cat.id] ?? '0')
    return sum + (cents ?? 0)
  }, 0)

  const currentYear = getCurrentMonthKey().year
  const [selectedYear, selectedMonth] = effectiveMonth.split('-')
  const yearOptions = React.useMemo(() => {
    const years = new Set<number>()
    for (let y = currentYear - 5; y <= currentYear + 5; y++) {
      years.add(y)
    }
    for (const snap of budgetSnapshots) {
      const y = Number(snap.effective_month.slice(0, 4))
      if (Number.isInteger(y)) years.add(y)
    }
    const selY = Number(selectedYear)
    if (Number.isInteger(selY)) years.add(selY)
    return Array.from(years).sort((a, b) => a - b)
  }, [currentYear, budgetSnapshots, selectedYear])

  const draftSum =
    (Number.isFinite(Number(allocDraft.needs)) ? Number(allocDraft.needs) : 0) +
    (Number.isFinite(Number(allocDraft.fun)) ? Number(allocDraft.fun) : 0) +
    (Number.isFinite(Number(allocDraft.future_you)) ? Number(allocDraft.future_you) : 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your global bucket target allocations, expense categories, and monthly category
          budgets.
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
        <div
          data-testid="settings-skeleton"
          className="flex flex-col gap-6 md:grid md:grid-cols-[220px_1fr] md:items-start"
        >
          <span className="sr-only" role="status">
            Loading settings...
          </span>
          <div className="flex flex-row gap-1 overflow-x-auto md:flex-col">
            <Skeleton className="h-10 w-44 md:w-full" />
            <Skeleton className="h-10 w-32 md:w-full" />
            <Skeleton className="h-10 w-40 md:w-full" />
          </div>
          <Card>
            <CardHeader className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-10 w-28" />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="flex flex-col gap-6 md:grid md:grid-cols-[220px_1fr] md:items-start">
          <nav
            aria-label="Settings sections"
            className="flex flex-row gap-1 overflow-x-auto md:flex-col"
          >
            {SETTINGS_SECTIONS.map((section) => {
              const isActive = activeSection === section.id
              return (
                <Button
                  key={section.id}
                  type="button"
                  variant={isActive ? 'secondary' : 'ghost'}
                  aria-current={isActive ? 'page' : undefined}
                  className="justify-start whitespace-nowrap"
                  onClick={() => setActiveSection(section.id)}
                >
                  {section.label}
                </Button>
              )
            })}
          </nav>

          <div>
            {activeSection === 'allocations' && (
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
            )}

            {activeSection === 'categories' && (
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
            )}

            {activeSection === 'budgets' && (
          <Card>
            <CardHeader>
              <CardTitle>Category budgets</CardTitle>
              <CardDescription>
                Set monthly category spending limits starting from an effective month. Changes
                carry forward until a newer budget snapshot takes effect.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleSaveBudget} className="space-y-4" noValidate>
                {budgetError && (
                  <div
                    role="alert"
                    className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {budgetError}
                  </div>
                )}

                {budgetSaved && (
                  <div
                    role="status"
                    className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300"
                  >
                    Budget snapshot saved.
                  </div>
                )}

                <div className="max-w-sm space-y-2">
                  <Label>Effective month</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={selectedMonth}
                      onValueChange={(mm) => handleEffectiveMonthChange(`${selectedYear}-${mm}`)}
                      disabled={savingBudget}
                    >
                      <SelectTrigger aria-label="Effective month">
                        <SelectValue placeholder="Month" />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTH_OPTIONS.map((m) => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={selectedYear}
                      onValueChange={(yyyy) => handleEffectiveMonthChange(`${yyyy}-${selectedMonth}`)}
                      disabled={savingBudget}
                    >
                      <SelectTrigger aria-label="Effective year">
                        <SelectValue placeholder="Year" />
                      </SelectTrigger>
                      <SelectContent>
                        {yearOptions.map((y) => (
                          <SelectItem key={y} value={String(y)}>
                            {y}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {categories.map((cat) => (
                    <div key={cat.id} className="space-y-1">
                      <Label htmlFor={`budget-cat-${cat.id}`}>{cat.name}</Label>
                      <Input
                        id={`budget-cat-${cat.id}`}
                        type="text"
                        inputMode="decimal"
                        value={budgetDraft[cat.id] ?? '0.00'}
                        onChange={(e) => {
                          setBudgetSaved(false)
                          setBudgetDraft((prev) => ({ ...prev, [cat.id]: e.target.value }))
                        }}
                        disabled={savingBudget}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Total budgeted:{' '}
                    <span className="font-medium text-foreground">
                      {formatCents(draftBudgetTotalCents)}
                    </span>
                  </p>
                  <Button type="submit" disabled={savingBudget} className="w-full sm:w-auto">
                    {savingBudget ? 'Saving...' : 'Save budget'}
                  </Button>
                </div>
              </form>

              {budgetSnapshots.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium">Saved budget versions</h3>
                  <ul className="divide-y rounded-md border">
                    {budgetSnapshots.map((snap) => {
                      const snapTotal = Object.values(snap.limitsByCategoryId).reduce(
                        (sum, v) => sum + v,
                        0,
                      )
                      const isExpanded = Boolean(expandedBudgetIds[snap.id])
                      const nonZeroCategories = categories.filter(
                        (cat) => (snap.limitsByCategoryId[cat.id] ?? 0) > 0,
                      )
                      return (
                        <li key={snap.id} className="px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-sm">
                              <span className="font-medium">Effective {snap.effective_month}</span>
                              <span className="ml-2 text-muted-foreground">
                                ({formatCents(snapTotal)})
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-expanded={isExpanded}
                                aria-label={`${isExpanded ? 'Hide' : 'View'} budget snapshot ${snap.effective_month}`}
                                onClick={() =>
                                  setExpandedBudgetIds((prev) => ({
                                    ...prev,
                                    [snap.id]: !prev[snap.id],
                                  }))
                                }
                              >
                                {isExpanded ? 'Hide' : 'View'}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEffectiveMonthChange(snap.effective_month)}
                              >
                                Load
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete budget snapshot ${snap.effective_month}`}
                                disabled={deletingBudgetId === snap.id}
                                onClick={() => handleDeleteBudgetSnapshot(snap.id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                              </Button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-2 rounded-md border bg-muted/30 p-3">
                              {nonZeroCategories.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                  All categories set to $0.00.
                                </p>
                              ) : (
                                <dl className="grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                                  {nonZeroCategories.map((cat) => (
                                    <div
                                      key={cat.id}
                                      className="flex items-center justify-between py-0.5"
                                    >
                                      <dt className="text-muted-foreground">{cat.name}</dt>
                                      <dd className="font-medium">
                                        {formatCents(snap.limitsByCategoryId[cat.id] ?? 0)}
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              )}
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
