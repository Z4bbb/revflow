import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { signIn } from '../../api/session'
import { Button } from '../../components/button'

const schema = z.object({
  username: z.string().trim().min(1, 'Enter the username.'),
  password: z.string().min(1, 'Enter the password.'),
})
type Login = z.infer<typeof schema>

const messages = {
  refused: 'The username or password is not right.',
  unreachable: 'n8n could not be reached or did not answer as expected. Check that it is running, then try again.',
}

const fields = [
  { name: 'username', label: 'Username', type: 'text', autoComplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
] as const

export function SignInPage({ expired }: { expired: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { register, handleSubmit, setError, setFocus, resetField, formState } = useForm<Login>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  })
  const { errors, isSubmitting } = formState

  // The page that had focus is gone after signing out or after an expired login.
  useEffect(() => heading.current?.focus(), [])

  const submit = handleSubmit(async ({ username, password }) => {
    const outcome = await signIn(username, password)
    if (outcome === 'signed-in') return // The dashboard replaces this page.
    if (outcome === 'refused') resetField('password')
    setError('root', { message: messages[outcome] })
    setFocus('password')
  })

  return (
    <main className="flex min-h-screen flex-col items-center bg-surface px-4 py-12 text-app sm:py-20">
      <title>Sign in · RevFlow</title>
      <div className="w-full max-w-90 rounded-control border border-line bg-white p-5 lg:p-6">
        <p>
          <span className="text-group font-semibold">RevFlow</span>{' '}
          <span className="text-meta text-slate">for Northstar</span>
        </p>
        <h1 ref={heading} tabIndex={-1} className="pt-3 text-page font-semibold">
          Sign in
        </h1>
        {expired && <p className="pt-2">Your login is no longer accepted. Sign in again.</p>}
        <form noValidate onSubmit={submit} className="space-y-4 pt-4">
          {fields.map(({ name, label, type, autoComplete }) => {
            const error = errors[name]?.message
            return (
              <div key={name}>
                <label htmlFor={`sign-in-${name}`} className="block pb-1 font-semibold">
                  {label}
                </label>
                <input
                  id={`sign-in-${name}`}
                  type={type}
                  autoComplete={autoComplete}
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-required
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `sign-in-${name}-error` : undefined}
                  className={`block h-11 w-full rounded-control border bg-white px-3 text-ink ${error ? 'border-danger' : 'border-control'}`}
                  {...register(name)}
                />
                {error && (
                  <p id={`sign-in-${name}-error`} className="pt-1 text-meta text-danger">
                    {error}
                  </p>
                )}
              </div>
            )
          })}
          <div role="alert">
            {errors.root && <p className="text-danger">{errors.root.message}</p>}
          </div>
          <Button type="submit" variant="navy" size="dashboard" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <p className="pt-4 text-meta text-slate">
          For Northstar staff. Reloading the page signs you out.
        </p>
      </div>
    </main>
  )
}
