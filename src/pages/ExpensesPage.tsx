import * as React from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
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
import { createCategory, listCategories } from '@/lib/categories'
import { centsToInputValue, formatCents, parseAmountToCents } from '@/lib/currency'
import { createExpense, deleteExpense, listExpenses, updateExpense } from '@/lib/expenses'
import type { Category, Expense } from '@/types/database'

const NO_CATEGORY = '__none__'

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = React.useState<Expense[]>([])
  const [categories, setCategories] = React.useState<Category[]>([])
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null)
  const [amountInput, setAmountInput] = React.useState('')
  const [occurredOn, setOccurredOn] = React.useState(todayIsoDate)
  const [categoryId, setCategoryId] = React.useState<string>(NO_CATEGORY)
  const [note, setNote] = React.useState('')
  const [newCategoryName, setNewCategoryName] = React.useState('')
  const [formError, setFormError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [creatingCategory, setCreatingCategory] = React.useState(false)

  const refreshData = React.useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [expData, catData] = await Promise.all([listExpenses(), listCategories()])
      setExpenses(expData)
      setCategories(catData)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load expenses.')
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    refreshData()
  }, [refreshData])

  const categoryMap = React.useMemo(() => {
    return new Map(categories.map((c) => [c.id, c.name]))
  }, [categories])

  const totalCents = React.useMemo(() => {
    return expenses.reduce((sum, item) => sum + item.amount_cents, 0)
  }, [expenses])

  const openAddDialog = () => {
    setEditingExpense(null)
    setAmountInput('')
    setOccurredOn(todayIsoDate())
    setCategoryId(NO_CATEGORY)
    setNote('')
    setNewCategoryName('')
    setFormError(null)
    setDialogOpen(true)
  }

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense)
    setAmountInput(centsToInputValue(expense.amount_cents))
    setOccurredOn(expense.occurred_on)
    setCategoryId(expense.category_id ?? NO_CATEGORY)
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

    setSaving(true)
    try {
      const payload = {
        amount_cents: amountCents,
        occurred_on: occurredOn,
        category_id: categoryId === NO_CATEGORY ? null : categoryId,
        note,
      }

      if (editingExpense) {
        const updated = await updateExpense(editingExpense.id, payload)
        setExpenses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      } else {
        const created = await createExpense(payload)
        setExpenses((prev) => [created, ...prev])
      }
      setDialogOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save expense.')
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
      setLoadError(err instanceof Error ? err.message : 'Failed to delete expense.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            Total logged: <span className="font-medium text-foreground">{formatCents(totalCents)}</span>
          </p>
        </div>
        <Button type="button" onClick={openAddDialog} className="w-full sm:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add expense</span>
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

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-medium">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground" role="status">
              Loading expenses...
            </p>
          ) : expenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No expenses yet. Add your first expense to start tracking.
              </p>
              <Button type="button" variant="outline" size="sm" onClick={openAddDialog}>
                Add your first expense
              </Button>
            </div>
          ) : (
            <ul className="divide-y">
              {expenses.map((expense) => {
                const categoryName = expense.category_id
                  ? categoryMap.get(expense.category_id)
                  : undefined
                return (
                  <li
                    key={expense.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{formatCents(expense.amount_cents)}</span>
                        {categoryName && (
                          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                            {categoryName}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-sm text-muted-foreground">
                        {expense.occurred_on}
                        {expense.note ? ` — ${expense.note}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit expense ${formatCents(expense.amount_cents)}`}
                        onClick={() => openEditDialog(expense)}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete expense ${formatCents(expense.amount_cents)}`}
                        onClick={() => handleDelete(expense.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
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
            <DialogTitle>{editingExpense ? 'Edit expense' : 'Add expense'}</DialogTitle>
            <DialogDescription>
              {editingExpense
                ? 'Update the expense details below.'
                : 'Record a new personal expense.'}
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
              <Label htmlFor="expense-category">Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId} disabled={saving}>
                <SelectTrigger id="expense-category">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CATEGORY}>Uncategorized</SelectItem>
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
                placeholder="Coffee, groceries, etc."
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
                {saving ? 'Saving...' : editingExpense ? 'Save changes' : 'Save expense'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
