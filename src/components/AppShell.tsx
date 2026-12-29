import * as React from 'react'
import { LogOut, Receipt, Settings, User } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/AuthContext'

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth()
  const [signingOut, setSigningOut] = React.useState(false)
  const [imgError, setImgError] = React.useState(false)

  const avatarUrl =
    (typeof user?.user_metadata?.avatar_url === 'string' && user.user_metadata.avatar_url) ||
    (typeof user?.user_metadata?.picture === 'string' && user.user_metadata.picture) ||
    null

  React.useEffect(() => {
    setImgError(false)
  }, [avatarUrl])

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-muted/20">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <NavLink
            to="/"
            end
            className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-foreground transition-opacity hover:opacity-80"
          >
            <Receipt className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-lg">dibs</span>
          </NavLink>

          <nav aria-label="Main navigation" className="flex items-center gap-2">
            <NavLink
              to="/settings"
              aria-label="Settings"
              className={({ isActive }) =>
                `inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
                  isActive
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                }`
              }
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </NavLink>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="User menu"
                  className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-input bg-background text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {avatarUrl && !imgError ? (
                    <img
                      src={avatarUrl}
                      alt={user?.email ?? 'User profile'}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                    />
                  ) : (
                    <User className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {user?.email && (
                  <>
                    <DropdownMenuLabel className="max-w-[220px] truncate font-normal text-muted-foreground">
                      {user.email}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem
                  onSelect={handleSignOut}
                  disabled={signingOut}
                  className="cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
