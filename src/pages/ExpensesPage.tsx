import * as React from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { getBucketAllocations } from '@/lib/allocations'
import {
  BUCKETS,
  type BucketAllocations,
  type CategoryBudgetSnapshot,
  computeCategoryBudgetComparison,
  computeMonthlyBenchmarks,
  DEFAULT_ALLOCATIONS,
  DEFAULT_TRANSACTION_FILTERS,
  DEFAULT_TRANSACTION_SORT,
  filterTransactions,
  formatMonthLabel,
  formatShortDate,
  getBucketLabel,
  getCurrentMonthKey,
  getMonthRange,
  hasActiveTransactionFilters,
  type MonthKey,
  NO_BUCKET_FILTER_KEY,
  resolveActiveBudget,
  shiftMonth,
  sortTransactions,
  sortTransactionsByRecentDate,
  type TransactionFilterState,
  type TransactionSortField,
  type TransactionSortState,
  UNCATEGORIZED_FILTER_KEY,
} from '@/lib/budget'
import { createCategory, listCategories } from '@/lib/categories'
import { listCategoryBudgets } from '@/lib/categoryBudgets'
import { centsToInputValue, formatCents, parseAmountToCents } from '@/lib/currency'
import { createExpense, deleteExpense, listExpenses, updateExpense } from '@/lib/expenses'
import type { BucketId, Category, Expense, TransactionType } from '@/types/database'

const NONE_VALUE = '__none__'

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatPct(value: number | null): string {
  if (value === null) return '—'
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`
}

export default function ExpensesPage() {
  const [monthKey, setMonthKey] = React.useState<MonthKey>(() => getCurrentMonthKey())
  const [expenses, setExpenses] = React.useState<Expense[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [allocations, setAllocations] = React.useState<BucketAllocations>(DEFAULT_ALLOCATIONS)
  const [budgetSnapshots, setBudgetSnapshots] = React.useState<CategoryBudgetSnapshot[]>([])
  const [showBudgetComparison, setShowBudgetComparison] = React.useState(true)
  const [showFilters, setShowFilters] = React.useState(false)
  const [showSort, setShowSort] = React.useState(false)
  const filterPopoverRef = React.useRef<HTMLDivElement>(null)
  const sortPopoverRef = React.useRef<HTMLDivElement>(null)
  const [filters, setFilters] = React.useState<TransactionFilterState>(DEFAULT_TRANSACTION_FILTERS)
  const [sort, setSort] = React.useState<TransactionSortState>(DEFAULT_TRANSACTION_SORT)
  const [staticLoading, setStaticLoading] = React.useState(true)
  const [expensesLoading, setExpensesLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const loading = staticLoading || expensesLoading

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null)
  const [txType, setTxType] = React.useState<TransactionType>('expense')
  const [txBucket, setTxBucket] = React.useState<string>(NONE_VALUE)
  const [amountInput, setAmountInput] = React.useState('')
  const [occurredOn, setOccurredOn] = React.useState(todayIsoDate)
  const [categoryId, setCategoryId] = React.useState<string>(NONE_VALUE)
  const [note, setNote] = React.useState('')
  const [newCategoryName, setNewCategoryName] = React.useState('')
  const [showNewCategory, setShowNewCategory] = React.useState(false)
  const [formError, setFormError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [creatingCategory, setCreatingCategory] = React.useState(false)
  const [deletingExpense, setDeletingExpense] = React.useState<Expense | null>(null)
  const [deleting, setDeleting] = React.useState(false)
  const amountInputRef = React.useRef<HTMLInputElement>(null)

  const monthRange = React.useMemo(() => getMonthRange(monthKey), [monthKey])

  React.useEffect(() => {
    let active = true
    const loadStatic = async () => {
      setStaticLoading(true)
      try {
        const [catData, allocData, budgetData] = await Promise.all([
          listCategories(),
          getBucketAllocations(),
          listCategoryBudgets(),
        ])
        if (!active) return
        setCategories(catData)
        setAllocations(allocData)
        setBudgetSnapshots(budgetData)
      } catch (err) {
        if (!active) return
        setLoadError(err instanceof Error ? err.message : 'Failed to load transactions.')
      } finally {
        if (active) setStaticLoading(false)
      }
    }
    loadStatic()
    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    let active = true
    const loadExpenses = async () => {
      setExpensesLoading(true)
      setLoadError(null)
      try {
        const expData = await listExpenses(monthRange)
        if (!active) return
        setExpenses(sortTransactionsByRecentDate(expData))
      } catch (err) {
        if (!active) return
        setLoadError(err instanceof Error ? err.message : 'Failed to load transactions.')
      } finally {
        if (active) setExpensesLoading(false)
      }
    }
    loadExpenses()
    return () => {
      active = false
    }
  }, [monthRange])

  React.useEffect(() => {
    if (!showFilters && !showSort) return

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (!target) return
      if (target.closest('[data-radix-popper-content-wrapper]')) return

      if (showFilters && filterPopoverRef.current && !filterPopoverRef.current.contains(target)) {
        setShowFilters(false)
      }
      if (showSort && sortPopoverRef.current && !sortPopoverRef.current.contains(target)) {
        setShowSort(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (document.querySelector('[data-radix-popper-content-wrapper]')) return
        setShowFilters(false)
        setShowSort(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [showFilters, showSort])

  const categoryMap = React.useMemo(() => {
    return new Map(categories.map((c) => [c.id, c.name]))
  }, [categories])

  const benchmarks = React.useMemo(
    () => computeMonthlyBenchmarks(expenses, allocations),
    [expenses, allocations],
  )

  const activeBudget = React.useMemo(
    () => resolveActiveBudget(budgetSnapshots, monthKey),
    [budgetSnapshots, monthKey],
  )

  const categoryComparison = React.useMemo(
    () =>
      activeBudget
        ? computeCategoryBudgetComparison(expenses, categories, activeBudget)
        : null,
    [expenses, categories, activeBudget],
  )

  const visibleBudgetRows = React.useMemo(
    () =>
      categoryComparison
        ? categoryComparison.rows.filter((r) => !(r.limitCents === 0 && r.netCents === 0))
        : [],
    [categoryComparison],
  )

  const filtersActive = React.useMemo(() => hasActiveTransactionFilters(filters), [filters])
  const isCustomSort =
    sort.field !== DEFAULT_TRANSACTION_SORT.field ||
    sort.direction !== DEFAULT_TRANSACTION_SORT.direction

  const filteredAndSortedExpenses = React.useMemo(
    () => sortTransactions(filterTransactions(expenses, filters), sort, categoryMap),
    [expenses, filters, sort, categoryMap],
  )

  const handleShiftMonth = (delta: number) => {
    setMonthKey((prev) => shiftMonth(prev, delta))
    setFilters(DEFAULT_TRANSACTION_FILTERS)
    setSort(DEFAULT_TRANSACTION_SORT)
  }

  const toggleFilterValue = <T extends string>(
    field: 'types' | 'categoryIds' | 'buckets',
    value: T,
  ) => {
    setFilters((prev) => {
      const current = prev[field] as T[]
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
      return { ...prev, [field]: next }
    })
  }

  const clearFilters = () => {
    setFilters(DEFAULT_TRANSACTION_FILTERS)
  }

  const openAddDialog = () => {
    const currentMonth = getCurrentMonthKey()
    const isCurrentMonth =
      monthKey.year === currentMonth.year && monthKey.month === currentMonth.month
    setEditingExpense(null)
    setTxType('expense')
    setTxBucket(NONE_VALUE)
    setAmountInput('')
    setOccurredOn(isCurrentMonth ? todayIsoDate() : monthRange.startDate)
    setCategoryId(NONE_VALUE)
    setNote('')
    setNewCategoryName('')
    setShowNewCategory(false)
    setFormError(null)
    setDialogOpen(true)
  }

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense)
    setTxType(expense.type)
    setTxBucket(expense.bucket ?? NONE_VALUE)
    setAmountInput(centsToInputValue(expense.amount_cents))
    setOccurredOn(expense.occurred_on)
    setCategoryId(expense.category_id ?? NONE_VALUE)
    setNote(expense.note)
    setNewCategoryName('')
    setShowNewCategory(false)
    setFormError(null)
    setDialogOpen(true)
  }

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return
    setFormError(null)
    setCreatingCategory(true)
    try {
      const created = await createCategory(newCategoryName)
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
      )
      setCategoryId(created.id)
      setNewCategoryName('')
      setShowNewCategory(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create category.')
    } finally {
      setCreatingCategory(false)
    }
  }

  const saveExpense = async (keepOpen: boolean) => {
    setFormError(null)

    const amountCents = parseAmountToCents(amountInput)
    if (amountCents === null) {
      setFormError('Enter a valid positive amount (e.g. 12.50).')
      return
    }
    if (!occurredOn) {
      setFormError('Please select a date.')
      return
    }

    const resolvedBucket = txBucket === NONE_VALUE ? null : (txBucket as BucketId)
    const resolvedCategoryId = categoryId === NONE_VALUE ? null : categoryId

    if (txType === 'expense') {
      if (!resolvedBucket) {
        setFormError('Please select a bucket for this expense.')
        return
      }
      if (!resolvedCategoryId) {
        setFormError('Please select a category for this expense.')
        return
      }
    }

    setSaving(true)
    try {
      const payload = {
        type: txType,
        bucket: resolvedBucket,
        amount_cents: amountCents,
        occurred_on: occurredOn,
        category_id: resolvedCategoryId,
        note,
      }

      if (editingExpense) {
        const updated = await updateExpense(editingExpense.id, payload)
        setExpenses((prev) =>
          sortTransactionsByRecentDate(
            updated.occurred_on >= monthRange.startDate && updated.occurred_on <= monthRange.endDate
              ? prev.map((item) => (item.id === updated.id ? updated : item))
              : prev.filter((item) => item.id !== updated.id),
          ),
        )
        setDialogOpen(false)
      } else {
        const created = await createExpense(payload)
        if (
          created.occurred_on >= monthRange.startDate &&
          created.occurred_on <= monthRange.endDate
        ) {
          setExpenses((prev) => sortTransactionsByRecentDate([created, ...prev]))
        }
        if (keepOpen) {
          setAmountInput('')
          setNote('')
          setTimeout(() => amountInputRef.current?.focus(), 0)
        } else {
          setDialogOpen(false)
        }
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save transaction.')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveExpense(false)
  }

  const handleConfirmDelete = async () => {
    if (!deletingExpense) return
    setLoadError(null)
    setDeleting(true)
    try {
      await deleteExpense(deletingExpense.id)
      setExpenses((prev) => prev.filter((item) => item.id !== deletingExpense.id))
      setDeletingExpense(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to delete transaction.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => handleShiftMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-[160px] text-center sm:text-left">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {formatMonthLabel(monthKey)}
            </h1>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => handleShiftMonth(1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <Button type="button" onClick={openAddDialog} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add transaction</span>
        </Button>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {loadError}
        </div>
      )}

      <div className="space-y-4">
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Total Income
                </p>
                {loading ? (
                  <Skeleton className="mt-1 h-8 w-28" />
                ) : (
                  <p className="text-2xl font-bold">{formatCents(benchmarks.totalIncomeCents)}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Net Spend
                </p>
                {loading ? (
                  <Skeleton className="mt-1 h-8 w-28" />
                ) : (
                  <p className="text-2xl font-bold">{formatCents(benchmarks.totalNetSpendCents)}</p>
                )}
              </div>
            </div>

            {loading ? (
              <Skeleton className="h-6 w-36 rounded-full" />
            ) : (
              <span
                className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium ${
                  benchmarks.incomeDeltaCents >= 0
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-destructive/15 text-destructive'
                }`}
              >
                {benchmarks.incomeDeltaCents >= 0
                  ? `+${formatCents(benchmarks.incomeDeltaCents)} under income`
                  : `-${formatCents(Math.abs(benchmarks.incomeDeltaCents))} over income`}
              </span>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          {benchmarks.buckets.map((bucket) => {
            const isOver =
              bucket.id !== 'future_you' &&
              bucket.actualPct !== null &&
              bucket.actualPct > bucket.targetPct
            const barWidth =
              bucket.actualPct === null ? 0 : Math.min(100, Math.max(0, bucket.actualPct))

            return (
              <Card key={bucket.id} className="min-w-0">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {bucket.label}
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">Target {bucket.targetPct}%</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {loading ? (
                    <>
                      <div className="flex items-baseline justify-between gap-2">
                        <Skeleton className="h-8 w-16" />
                        <Skeleton className="h-5 w-16" />
                      </div>
                      <Skeleton className="h-2 w-full rounded-full" />
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl font-bold">{formatPct(bucket.actualPct)}</span>
                          {bucket.actualPct !== null && (
                            <span className="text-xs text-muted-foreground">of spend</span>
                          )}
                        </div>
                        <span className="text-sm font-medium text-muted-foreground">
                          {formatCents(bucket.netCents)}
                        </span>
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className={`h-full transition-all ${
                            isOver ? 'bg-destructive' : 'bg-primary'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute top-0 bottom-0 w-0.5 bg-foreground/60"
                          style={{ left: `${bucket.targetPct}%` }}
                        />
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {categoryComparison && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-medium">Category budget</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Effective {categoryComparison.effectiveMonth}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-expanded={showBudgetComparison}
                aria-label="Toggle category budget comparison"
                onClick={() => setShowBudgetComparison((prev) => !prev)}
              >
                {showBudgetComparison ? (
                  <>
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    <span>Show</span>
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          {showBudgetComparison && (
            <CardContent className="space-y-4">
              <div className="flex flex-col gap-2 rounded-md border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
                  <div>
                    <span className="text-muted-foreground">Total Net Spend: </span>
                    <span className="font-semibold">
                      {formatCents(categoryComparison.totalNetSpendCents)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Total Budgeted: </span>
                    <span className="font-semibold">
                      {formatCents(categoryComparison.totalBudgetedCents)}
                    </span>
                  </div>
                </div>
                <span
                  className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    categoryComparison.totalRemainingCents >= 0
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-destructive/15 text-destructive'
                  }`}
                >
                  {categoryComparison.totalRemainingCents >= 0
                    ? `${formatCents(categoryComparison.totalRemainingCents)} remaining`
                    : `${formatCents(Math.abs(categoryComparison.totalRemainingCents))} over budget`}
                </span>
              </div>

              {visibleBudgetRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No budgeted categories or category spending for this month.
                </p>
              ) : (
                <div className="space-y-3">
                  {visibleBudgetRows.map((row) => {
                    const isOver = row.netCents > row.limitCents
                    const pct =
                      row.limitCents > 0
                        ? Math.min(100, Math.max(0, (row.netCents / row.limitCents) * 100))
                        : row.netCents > 0
                          ? 100
                          : 0

                    return (
                      <div key={row.categoryId} className="space-y-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                          <span className="font-medium">{row.categoryName}</span>
                          <div className="flex items-baseline gap-3">
                            <span>
                              {formatCents(row.netCents)} / {formatCents(row.limitCents)}
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                isOver
                                  ? 'text-destructive'
                                  : 'text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {row.remainingCents >= 0
                                ? `${formatCents(row.remainingCents)} left`
                                : `${formatCents(Math.abs(row.remainingCents))} over`}
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className={`h-full transition-all ${
                              isOver ? 'bg-destructive' : 'bg-primary'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          )}
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <CardTitle className="text-base font-medium">Transactions</CardTitle>
              {!loading && expenses.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  {filtersActive
                    ? `Showing ${filteredAndSortedExpenses.length} of ${expenses.length}`
                    : `${expenses.length} total`}
                </span>
              )}
            </div>
            {!loading && expenses.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    aria-label="Search transactions by note"
                    placeholder="Search notes..."
                    value={filters.search}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, search: e.target.value }))
                    }
                    className="h-9 w-40 pl-8 pr-7 text-xs sm:w-48"
                  />
                  {filters.search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div ref={filterPopoverRef} className="relative">
                  <Button
                    type="button"
                    variant={showFilters || filtersActive ? 'secondary' : 'outline'}
                    size="icon"
                    aria-label="Toggle transaction filters"
                    aria-expanded={showFilters}
                    onClick={() => {
                      setShowFilters((prev) => !prev)
                      setShowSort(false)
                    }}
                  >
                    <Filter className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  {showFilters && (
                    <div
                      role="region"
                      aria-label="Transaction filters"
                      className="absolute right-0 top-full z-50 mt-2 w-72 rounded-md border bg-popover p-3 text-popover-foreground shadow-md sm:w-80"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" variant="outline" size="sm">
                                <span>
                                  Type{filters.types.length > 0 ? ` (${filters.types.length})` : ''}
                                </span>
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                              <DropdownMenuCheckboxItem
                                checked={filters.types.includes('expense')}
                                onSelect={(e) => e.preventDefault()}
                                onCheckedChange={() => toggleFilterValue('types', 'expense')}
                              >
                                Expense
                              </DropdownMenuCheckboxItem>
                              <DropdownMenuCheckboxItem
                                checked={filters.types.includes('income')}
                                onSelect={(e) => e.preventDefault()}
                                onCheckedChange={() => toggleFilterValue('types', 'income')}
                              >
                                Income
                              </DropdownMenuCheckboxItem>
                            </DropdownMenuContent>
                          </DropdownMenu>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" variant="outline" size="sm">
                                <span>
                                  Category
                                  {filters.categoryIds.length > 0
                                    ? ` (${filters.categoryIds.length})`
                                    : ''}
                                </span>
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="max-h-64 overflow-y-auto">
                              {categories.map((cat) => (
                                <DropdownMenuCheckboxItem
                                  key={cat.id}
                                  checked={filters.categoryIds.includes(cat.id)}
                                  onSelect={(e) => e.preventDefault()}
                                  onCheckedChange={() => toggleFilterValue('categoryIds', cat.id)}
                                >
                                  {cat.name}
                                </DropdownMenuCheckboxItem>
                              ))}
                              <DropdownMenuCheckboxItem
                                checked={filters.categoryIds.includes(UNCATEGORIZED_FILTER_KEY)}
                                onSelect={(e) => e.preventDefault()}
                                onCheckedChange={() =>
                                  toggleFilterValue('categoryIds', UNCATEGORIZED_FILTER_KEY)
                                }
                              >
                                Uncategorized
                              </DropdownMenuCheckboxItem>
                            </DropdownMenuContent>
                          </DropdownMenu>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button type="button" variant="outline" size="sm">
                                <span>
                                  Bucket
                                  {filters.buckets.length > 0 ? ` (${filters.buckets.length})` : ''}
                                </span>
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start">
                              {BUCKETS.map((bucket) => (
                                <DropdownMenuCheckboxItem
                                  key={bucket.id}
                                  checked={filters.buckets.includes(bucket.id)}
                                  onSelect={(e) => e.preventDefault()}
                                  onCheckedChange={() => toggleFilterValue('buckets', bucket.id)}
                                >
                                  {bucket.label}
                                </DropdownMenuCheckboxItem>
                              ))}
                              <DropdownMenuCheckboxItem
                                checked={filters.buckets.includes(NO_BUCKET_FILTER_KEY)}
                                onSelect={(e) => e.preventDefault()}
                                onCheckedChange={() =>
                                  toggleFilterValue('buckets', NO_BUCKET_FILTER_KEY)
                                }
                              >
                                No bucket
                              </DropdownMenuCheckboxItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <Label
                              htmlFor="filter-date-from"
                              className="text-xs text-muted-foreground"
                            >
                              From
                            </Label>
                            <Input
                              id="filter-date-from"
                              type="date"
                              min={monthRange.startDate}
                              max={monthRange.endDate}
                              value={filters.dateFrom}
                              onChange={(e) =>
                                setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))
                              }
                              className="h-8 w-auto text-xs"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <Label
                              htmlFor="filter-date-to"
                              className="text-xs text-muted-foreground"
                            >
                              To
                            </Label>
                            <Input
                              id="filter-date-to"
                              type="date"
                              min={monthRange.startDate}
                              max={monthRange.endDate}
                              value={filters.dateTo}
                              onChange={(e) =>
                                setFilters((prev) => ({ ...prev, dateTo: e.target.value }))
                              }
                              className="h-8 w-auto text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div ref={sortPopoverRef} className="relative">
                  <Button
                    type="button"
                    variant={showSort || isCustomSort ? 'secondary' : 'outline'}
                    size="icon"
                    aria-label="Toggle transaction sorting"
                    aria-expanded={showSort}
                    onClick={() => {
                      setShowSort((prev) => !prev)
                      setShowFilters(false)
                    }}
                  >
                    <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
                  </Button>

                  {showSort && (
                    <div
                      role="region"
                      aria-label="Transaction sorting"
                      className="absolute right-0 top-full z-50 mt-2 w-60 rounded-md border bg-popover p-3 text-popover-foreground shadow-md"
                    >
                      <div className="flex items-center gap-2">
                        <Label
                          htmlFor="sort-transactions-by"
                          className="shrink-0 text-xs text-muted-foreground"
                        >
                          Sort by
                        </Label>
                        <Select
                          value={sort.field}
                          onValueChange={(value) =>
                            setSort((prev) => ({ ...prev, field: value as TransactionSortField }))
                          }
                        >
                          <SelectTrigger
                            id="sort-transactions-by"
                            aria-label="Sort transactions by"
                            className="h-8 flex-1 text-xs"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="date">Date</SelectItem>
                            <SelectItem value="amount">Amount</SelectItem>
                            <SelectItem value="category">Category</SelectItem>
                            <SelectItem value="bucket">Bucket</SelectItem>
                            <SelectItem value="type">Type</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={
                            sort.direction === 'desc' ? 'Sort descending' : 'Sort ascending'
                          }
                          onClick={() =>
                            setSort((prev) => ({
                              ...prev,
                              direction: prev.direction === 'desc' ? 'asc' : 'desc',
                            }))
                          }
                        >
                          {sort.direction === 'desc' ? (
                            <>
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Desc</span>
                            </>
                          ) : (
                            <>
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Asc</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!loading && filtersActive && (
            <div
              aria-label="Active filters"
              className="mb-3 flex flex-wrap items-center gap-1.5"
            >
              {filters.search.trim() !== '' && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  <span>Search: &ldquo;{filters.search.trim()}&rdquo;</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              {filters.types.map((t) => (
                <button
                  key={`type-${t}`}
                  type="button"
                  onClick={() => toggleFilterValue('types', t)}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  <span>Type: {t === 'expense' ? 'Expense' : 'Income'}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ))}
              {filters.categoryIds.map((catId) => {
                const label =
                  catId === UNCATEGORIZED_FILTER_KEY
                    ? 'Uncategorized'
                    : (categoryMap.get(catId) ?? 'Unknown')
                return (
                  <button
                    key={`cat-${catId}`}
                    type="button"
                    onClick={() => toggleFilterValue('categoryIds', catId)}
                    className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                  >
                    <span>Category: {label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )
              })}
              {filters.buckets.map((b) => {
                const label =
                  b === NO_BUCKET_FILTER_KEY ? 'No bucket' : getBucketLabel(b as BucketId)
                return (
                  <button
                    key={`bucket-${b}`}
                    type="button"
                    onClick={() => toggleFilterValue('buckets', b)}
                    className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                  >
                    <span>Bucket: {label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )
              })}
              {(filters.dateFrom || filters.dateTo) && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, dateFrom: '', dateTo: '' }))}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80"
                >
                  <span>
                    Date: {filters.dateFrom || '...'} to {filters.dateTo || '...'}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            </div>
          )}

          {loading ? (
            <div data-testid="transactions-skeleton" className="divide-y">
              <span className="sr-only" role="status">
                Loading transactions...
              </span>
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-8 w-8" />
                    <Skeleton className="h-8 w-8" />
                  </div>
                </div>
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No transactions in {formatMonthLabel(monthKey)}. Add your first transaction to
                start tracking.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={openAddDialog}>
                Add your first transaction
              </Button>
            </div>
          ) : filteredAndSortedExpenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No transactions match your filters.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : (
            <ul className="divide-y">
              {filteredAndSortedExpenses.map((expense) => {
                const categoryName = expense.category_id
                  ? categoryMap.get(expense.category_id)
                  : undefined
                const isIncome = expense.type === 'income'
                const primaryLabel = categoryName ?? (isIncome ? 'Income' : 'Uncategorized')
                return (
                  <li
                    key={expense.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="font-medium text-foreground">{primaryLabel}</span>
                        {expense.note && (
                          <span className="truncate text-sm text-muted-foreground">
                            — {expense.note}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span>{formatShortDate(expense.occurred_on)}</span>
                        {expense.bucket && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-primary">
                              {getBucketLabel(expense.bucket)}
                              {isIncome ? ' (reimbursement)' : ''}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`font-semibold tabular-nums ${
                          isIncome ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }`}
                      >
                        {isIncome ? '+' : ''}
                        {formatCents(expense.amount_cents)}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit transaction ${formatCents(expense.amount_cents)}`}
                          onClick={() => openEditDialog(expense)}
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete transaction ${formatCents(expense.amount_cents)}`}
                          onClick={() => setDeletingExpense(expense)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingExpense ? 'Edit transaction' : 'Add transaction'}</DialogTitle>
            <DialogDescription>
              {editingExpense
                ? 'Update the transaction details below.'
                : 'Record a new expense or income transaction.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExpense} className="space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {formError}
              </div>
            )}

            <div className="space-y-2">
              <Label>Type</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={txType === 'expense' ? 'default' : 'outline'}
                  aria-pressed={txType === 'expense'}
                  onClick={() => setTxType('expense')}
                  disabled={saving}
                >
                  Expense
                </Button>
                <Button
                  type="button"
                  variant={txType === 'income' ? 'default' : 'outline'}
                  aria-pressed={txType === 'income'}
                  onClick={() => setTxType('income')}
                  disabled={saving}
                >
                  Income
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="expense-amount">Amount (USD)</Label>
                <Input
                  ref={amountInputRef}
                  id="expense-amount"
                  inputMode="decimal"
                  placeholder="12.50"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  disabled={saving}
                  autoFocus
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expense-date">Date</Label>
                <Input
                  id="expense-date"
                  type="date"
                  value={occurredOn}
                  onChange={(e) => setOccurredOn(e.target.value)}
                  disabled={saving}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-bucket">
                Bucket {txType === 'income' ? '(optional)' : ''}
              </Label>
              <Select value={txBucket} onValueChange={setTxBucket} disabled={saving}>
                <SelectTrigger id="expense-bucket">
                  <SelectValue placeholder="Select a bucket" />
                </SelectTrigger>
                <SelectContent>
                  {txType === 'income' && (
                    <SelectItem value={NONE_VALUE}>None (counts toward Total Income)</SelectItem>
                  )}
                  {BUCKETS.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="expense-category">
                  Category {txType === 'income' ? '(optional)' : ''}
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto px-2 py-0.5 text-xs"
                  onClick={() => setShowNewCategory((prev) => !prev)}
                  disabled={saving || creatingCategory}
                >
                  {showNewCategory ? 'Cancel new category' : '+ New category'}
                </Button>
              </div>
              <Select value={categoryId} onValueChange={setCategoryId} disabled={saving}>
                <SelectTrigger id="expense-category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {txType === 'income' && (
                    <SelectItem value={NONE_VALUE}>Uncategorized</SelectItem>
                  )}
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {showNewCategory && (
                <div className="flex gap-2 pt-1">
                  <Input
                    aria-label="New category name"
                    placeholder="New category name..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    disabled={saving || creatingCategory}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCreateCategory}
                    disabled={saving || creatingCategory || !newCategoryName.trim()}
                  >
                    {creatingCategory ? 'Adding...' : 'Add'}
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-note">Note (optional)</Label>
              <Input
                id="expense-note"
                placeholder="Coffee, groceries, paycheck, etc."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={saving}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              {!editingExpense && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => saveExpense(true)}
                  disabled={saving}
                >
                  Save &amp; add another
                </Button>
              )}
              <Button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingExpense
                    ? 'Save changes'
                    : 'Save transaction'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deletingExpense !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingExpense(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete transaction</DialogTitle>
            <DialogDescription>
              {deletingExpense
                ? `Are you sure you want to delete this ${formatCents(deletingExpense.amount_cents)} ${deletingExpense.type}${deletingExpense.note ? ` (${deletingExpense.note})` : ''}? This action cannot be undone.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingExpense(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
