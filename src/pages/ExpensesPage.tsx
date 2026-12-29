import * as React from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus, Settings2, Tags, Trash2 } from 'lucide-react'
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
import { getBucketAllocations, saveBucketAllocations } from '@/lib/allocations'
import {
  BUCKETS,
  type BucketAllocations,
  computeMonthlyBenchmarks,
  DEFAULT_ALLOCATIONS,
  formatMonthLabel,
  getBucketLabel,
  getCurrentMonthKey,
  getMonthRange,
  type MonthKey,
  shiftMonth,
  sortTransactionsByRecentDate,
  validateAllocations,
} from '@/lib/budget'
import { createCategory, deleteCategory, listCategories } from '@/lib/categories'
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

  const [allocDialogOpen, setAllocDialogOpen] = React.useState(false)
  const [allocDraft, setAllocDraft] = React.useState<{
    needs: string
    fun: string
    future_you: string
  }>({ needs: '50', fun: '30', future_you: '20' })
  const [allocError, setAllocError] = React.useState<string | null>(null)
  const [savingAlloc, setSavingAlloc] = React.useState(false)

  const [catDialogOpen, setCatDialogOpen] = React.useState(false)
  const [catManageName, setCatManageName] = React.useState('')
  const [catManageError, setCatManageError] = React.useState<string | null>(null)
  const [deletingCategoryId, setDeletingCategoryId] = React.useState<string | null>(null)

  const monthRange = React.useMemo(() => getMonthRange(monthKey), [monthKey])

  const refreshData = React.useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [expData, catData, allocData] = await Promise.all([
        listExpenses(monthRange),
        listCategories(),
        getBucketAllocations(),
      ])
      setExpenses(sortTransactionsByRecentDate(expData))
      setCategories(catData)
      setAllocations(allocData)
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

  const openAllocDialog = () => {
    setAllocDraft({
      needs: String(allocations.needs),
      fun: String(allocations.fun),
      future_you: String(allocations.future_you),
    })
    setAllocError(null)
    setAllocDialogOpen(true)
  }

  const openCatDialog = () => {
    setCatManageName('')
    setCatManageError(null)
    setCatDialogOpen(true)
  }

  const handleCreateCategory = async (nameToCreate: string, selectInForm: boolean) => {
    if (!nameToCreate.trim()) return
    if (selectInForm) {
      setFormError(null)
    } else {
      setCatManageError(null)
    }
    setCreatingCategory(true)
    try {
      const created = await createCategory(nameToCreate)
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
      )
      if (selectInForm) {
        setCategoryId(created.id)
        setNewCategoryName('')
      } else {
        setCatManageName('')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create category.'
      if (selectInForm) {
        setFormError(msg)
      } else {
        setCatManageError(msg)
      }
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleDeleteCategory = async (id: string) => {
    setCatManageError(null)
    setDeletingCategoryId(id)
    try {
      await deleteCategory(id)
      setCategories((prev) => prev.filter((c) => c.id !== id))
      if (categoryId === id) {
        setCategoryId(NONE_VALUE)
      }
    } catch (err) {
      setCatManageError(err instanceof Error ? err.message : 'Failed to delete category.')
    } finally {
      setDeletingCategoryId(null)
    }
  }

  const handleSaveAllocations = async (e: React.FormEvent) => {
    e.preventDefault()
    setAllocError(null)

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
      setAllocations(saved)
      setAllocDialogOpen(false)
    } catch (err) {
      setAllocError(err instanceof Error ? err.message : 'Failed to save allocations.')
    } finally {
      setSavingAlloc(false)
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

  const draftSum =
    (Number.isFinite(Number(allocDraft.needs)) ? Number(allocDraft.needs) : 0) +
    (Number.isFinite(Number(allocDraft.fun)) ? Number(allocDraft.fun) : 0) +
    (Number.isFinite(Number(allocDraft.future_you)) ? Number(allocDraft.future_you) : 0)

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

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={openAllocDialog}>
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            <span>Targets</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={openCatDialog}>
            <Tags className="h-4 w-4" aria-hidden="true" />
            <span>Categories</span>
          </Button>
          <Button type="button" onClick={openAddDialog} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add transaction</span>
          </Button>
        </div>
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
                  onClick={() => handleCreateCategory(newCategoryName, true)}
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

      <Dialog open={allocDialogOpen} onOpenChange={setAllocDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bucket target allocations</DialogTitle>
            <DialogDescription>
              Customize your target percentages for Needs, Fun, and Future you. Targets must sum
              to 100%.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAllocations} className="space-y-4" noValidate>
            {allocError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {allocError}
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
                  onChange={(e) => setAllocDraft((d) => ({ ...d, needs: e.target.value }))}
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
                  onChange={(e) => setAllocDraft((d) => ({ ...d, fun: e.target.value }))}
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
                  onChange={(e) => setAllocDraft((d) => ({ ...d, future_you: e.target.value }))}
                  disabled={savingAlloc}
                />
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Total: <span className="font-medium text-foreground">{draftSum}%</span>
            </p>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAllocDialogOpen(false)}
                disabled={savingAlloc}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingAlloc}>
                {savingAlloc ? 'Saving...' : 'Save targets'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Manage categories</DialogTitle>
            <DialogDescription>
              Add or remove your personal categories. Categories in use by existing transactions
              cannot be deleted.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {catManageError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {catManageError}
              </div>
            )}

            <div className="flex gap-2">
              <Input
                aria-label="Add category name"
                placeholder="New category name..."
                value={catManageName}
                onChange={(e) => setCatManageName(e.target.value)}
                disabled={creatingCategory}
              />
              <Button
                type="button"
                onClick={() => handleCreateCategory(catManageName, false)}
                disabled={creatingCategory || !catManageName.trim()}
              >
                {creatingCategory ? 'Adding...' : 'Add'}
              </Button>
            </div>

            <ul className="max-h-64 divide-y overflow-y-auto rounded-md border">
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
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCatDialogOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
