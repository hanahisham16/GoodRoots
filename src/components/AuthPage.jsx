
import { ArrowLeft, ArrowUpRight, Eye, EyeOff, Leaf } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { foodCategories, roles } from '../data/demoData.js'
import { useApp } from '../context/useApp.js'

function AuthPage({ isRegister = false }) {
  const { login, register } = useApp()
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [account, setAccount] = useState({
    name: '',
    email: '',
    password: '',
    role: 'donor',
    organization: '',
    street: '',
    city: '',
    governorate: '',
    foodNeeds: ['Produce'],
  })

  const updateField = (event) => {
    const { name, value } = event.target

    setAccount((current) => ({
      ...current,
      [name]: value,
    }))

    setError('')
    setSuccess('')
  }

  const changeFoodNeed = (category) => {
    setAccount((current) => ({
      ...current,
      foodNeeds: current.foodNeeds.includes(category)
        ? current.foodNeeds.filter((item) => item !== category)
        : [...current.foodNeeds, category],
    }))

    setError('')
  }

  const finishSignIn = (signedInUser) => {
    navigate(`/dashboard/${signedInUser.role}`, { replace: true })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')
    setIsSubmitting(true)

    try {
      if (isRegister) {
        const result = await register(account)

        if (result.confirmationRequired) {
          setSuccess(
            'Your account has been created! Please check your email and click the confirmation link before logging in.'
          )
          return
        }

        finishSignIn(result.user)
      } else {
        const signedInUser = await login(account)
        finishSignIn(signedInUser)
      }
    } catch (submitError) {
      setError(submitError.message || 'Something went wrong. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-image">
        <div className="auth-image-shade" />
        <div className="auth-image-content">
          <span><Leaf size={18} /> GOOD FOOD, SHARED</span>
          <p>“A little extra can<br />mean a lot to someone.”</p>
          <small>Good things grow in community.</small>
        </div>
      </div>

      <div className="auth-content">
        <Link className="auth-back" to="/">
          <ArrowLeft size={16} /> Back to home
        </Link>

        <div className="auth-message">
          <span className="auth-badge">
            <Leaf size={14} />
            {isRegister ? 'JOIN THE GOODROOTS COMMUNITY' : 'GOOD TO HAVE YOU BACK'}
          </span>

          <h1>{isRegister ? 'Make room for good.' : 'Welcome back to good.'}</h1>

          <p>
            {isRegister
              ? 'Create an account to take part in your local food rescue community.'
              : 'Sign in to pick up where your community needs you.'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <>
                <label className="form-field">
                  <span>Your name</span>
                  <input
                    autoComplete="name"
                    name="name"
                    onChange={updateField}
                    placeholder="e.g. Maya Chen"
                    required
                    value={account.name}
                  />
                </label>

                <label className="form-field">
                  <span>I’m joining as</span>
                  <select
                    name="role"
                    onChange={updateField}
                    value={account.role}
                  >
                    {roles
                      .filter(({ value }) => value !== 'admin')
                      .map(({ value, label }) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="form-field">
                  <span>Organization or group</span>
                  <input
                    autoComplete="organization"
                    name="organization"
                    onChange={updateField}
                    placeholder="Your restaurant, charity, or group"
                    required
                    value={account.organization}
                  />
                </label>

                <label className="form-field">
                  <span>Street address</span>
                  <input
                    autoComplete="street-address"
                    name="street"
                    onChange={updateField}
                    placeholder="e.g. El Bahr Street, Building 12"
                    required
                    value={account.street}
                  />
                </label>

                <label className="form-field">
                  <span>City</span>
                  <input
                    autoComplete="address-level2"
                    name="city"
                    onChange={updateField}
                    placeholder="e.g. Tanta"
                    required
                    value={account.city}
                  />
                </label>

                <label className="form-field">
                  <span>Governorate</span>
                  <input
                    autoComplete="address-level1"
                    name="governorate"
                    onChange={updateField}
                    placeholder="e.g. Gharbia"
                    required
                    value={account.governorate}
                  />
                </label>

                {account.role === 'charity' && (
                  <fieldset className="food-needs-field">
                    <legend>Food categories you need</legend>

                    <div className="food-needs-options">
                      {foodCategories.map((category) => (
                        <label key={category}>
                          <input
                            checked={account.foodNeeds.includes(category)}
                            onChange={() => changeFoodNeed(category)}
                            type="checkbox"
                          />
                          <span>{category}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
              </>
            )}

            <label className="form-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                onChange={updateField}
                placeholder="you@example.com"
                required
                type="email"
                value={account.email}
              />
            </label>

            <label className="form-field">
              <span>
                Password {isRegister && <small>(at least 6 characters)</small>}
              </span>

              <span className="password-input">
                <input
                  aria-label="Password"
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  minLength={6}
                  name="password"
                  onChange={updateField}
                  placeholder="Enter your password"
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={account.password}
                />

                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="form-success" role="status">
                {success}
              </p>
            )}

            <button
              className="button button-green auth-submit"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting
                ? 'Please wait...'
                : isRegister
                  ? 'Create account'
                  : 'Log in'}

              {!isSubmitting && <ArrowUpRight size={17} />}
            </button>
          </form>

          <p className="auth-demo-note">
            Your account is securely managed by Supabase.
          </p>

          <p className="auth-switch">
            {isRegister
              ? 'Already part of the community?'
              : 'New to GoodRoots?'}{' '}

            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}

export default AuthPage
