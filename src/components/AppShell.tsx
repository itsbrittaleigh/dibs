import * as React from 'react'
import { LogOut, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth()
  const [signingOut, setSigningOut] = React.useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-muted/20">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <Receipt className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-lg">dibs</span>
          </div>

          <div className="flex items-center gap-3">
            {user?.email && (
              <span className="hidden max-w-[200px] truncate text-sm text-muted-foreground sm:inline">
                {user.email}
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
