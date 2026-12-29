import * as React from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getBucketAllocations } from '@/lib/allocations'
import {
  BUCKETS,
  type BucketAllocations,
  type CategoryBudgetSnapshot,
  computeCategoryBudgetComparison,
  computeMonthlyBenchmarks,
  DEFAULT_ALLOCATIONS,
  formatMonthLabel,
  getBucketLabel,
  getCurrentMonthKey,
  getMonthRange,
  type MonthKey,
  resolveActiveBudget,
  shiftMonth,
  sortTransactionsByRecentDate,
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
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null)
  const [txType, setTxType] = React.useState<TransactionType>('expense')
  const [txBucket, setTxBucket] = React.useState<string>(NONE_VALUE)
  const [amountInput, setAmountInput] = React.useState('')
  const [occurredOn, setOccurredOn] = React.useState(todayIsoDate)
  const [categoryId, setCategoryId] = React.useState<string>(NONE_VALUE)
  const [note, setNote] = React.useState('')
  const [newCategoryName, setNewCategoryName] = React.useState('')
  const [formError, setFormError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [creatingCategory, setCreatingCategory] = React.useState(false)

  const monthRange = React.useMemo(() => getMonthRange(monthKey), [monthKey])

  const refreshData = React.useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [expData, catData, allocData, budgetData] = await Promise.all([
        listExpenses(monthRange),
        listCategories(),
        getBucketAllocations(),
        listCategoryBudgets(),
      ])
      setExpenses(sortTransactionsByRecentDate(expData))
      setCategories(catData)
      setAllocations(allocData)
      setBudgetSnapshots(budgetData)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load transactions.')
    } finally {
      setLoading(false)
    }
  }, [monthRange])

  React.useEffect(() => {
    refreshData()
  }, [refreshData])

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

  const openAddDialog = () => {
    setEditingExpense(null)
    setTxType('expense')
    setTxBucket(NONE_VALUE)
    setAmountInput('')
    setOccurredOn(todayIsoDate())
    setCategoryId(NONE_VALUE)
    setNote('')
    setNewCategoryName('')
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
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create category.')
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault()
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
      } else {
        const created = await createExpense(payload)
        if (
          created.occurred_on >= monthRange.startDate &&
          created.occurred_on <= monthRange.endDate
        ) {
          setExpenses((prev) => sortTransactionsByRecentDate([created, ...prev]))
        }
      }
      setDialogOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save transaction.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    setLoadError(null)
    try {
      await deleteExpense(id)
      setExpenses((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to delete transaction.')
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
            onClick={() => setMonthKey((prev) => shiftMonth(prev, -1))}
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
            onClick={() => setMonthKey((prev) => shiftMonth(prev, 1))}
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
                <p className="text-2xl font-bold">{formatCents(benchmarks.totalIncomeCents)}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Net Spend
                </p>
                <p className="text-2xl font-bold">{formatCents(benchmarks.totalNetSpendCents)}</p>
              </div>
            </div>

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
          <CardTitle className="text-base font-medium">Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground" role="status">
              Loading transactions...
            </p>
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
          ) : (
            <ul className="divide-y">
              {expenses.map((expense) => {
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
                        <span>{expense.occurred_on}</span>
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
                          onClick={() => handleDelete(expense.id)}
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
                  id="expense-amount"
                  inputMode="decimal"
                  placeholder="12.50"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  disabled={saving}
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
              <Label htmlFor="expense-category">
                Category {txType === 'income' ? '(optional)' : ''}
              </Label>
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
    </div>
  )
}
