// import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
// import { createId, roles } from '../data/demoData.js'
// import { DATA_STORAGE_KEY, SESSION_STORAGE_KEY, loadStoredApp, saveSession, saveStoredApp } from '../utils/storage.js'
// import AppContext from './appContext.js'

// function publicUser(user) {
//   if (!user) return null
//   const safeUser = { ...user }
//   delete safeUser.password
//   return safeUser
// }

// function validateAccount(account) {
//   const { name, email, password, role, organization, foodNeeds } = account
//   if (!name?.trim()) throw new Error('Enter your name.')
//   if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) throw new Error('Enter a valid email address.')
//   if (!password || password.length < 6) throw new Error('Password must be at least 6 characters.')
//   if (!roles.some((item) => item.value === role)) throw new Error('Choose a valid account role.')
//   if (!organization?.trim()) throw new Error('Enter your organization or group name.')
//   if (role === 'charity' && (!Array.isArray(foodNeeds) || foodNeeds.length === 0)) {
//     throw new Error('Choose at least one preferred food category.')
//   }
// }

// export function AppProvider({ children }) {
//   const [initialData] = useState(loadStoredApp)
//   const [data, setData] = useState(initialData.data)
//   const dataRef = useRef(data)
//   const [userId, setUserId] = useState(() => {
//     const savedUser = initialData.data.users.find((item) => item.id === initialData.userId && item.active)
//     return savedUser?.id || null
//   })
//   const [toast, setToast] = useState(() => initialData.warning
//     ? { id: createId('toast'), message: initialData.warning, type: 'error' }
//     : null)
//   const user = publicUser(data.users.find((item) => item.id === userId && item.active))

//   const notify = useCallback((message, type = 'success') => {
//     const id = createId('toast')
//     setToast({ id, message, type })
//     window.setTimeout(() => {
//       setToast((current) => current?.id === id ? null : current)
//     }, 5000)
//   }, [])

//   useEffect(() => {
//     const syncStorage = (event) => {
//       if (event.key === DATA_STORAGE_KEY && event.newValue) {
//         try {
//           const nextData = JSON.parse(event.newValue)
//           if (!Array.isArray(nextData.users) || !Array.isArray(nextData.donations) || !Array.isArray(nextData.requests) || !Array.isArray(nextData.deliveries)) {
//             notify('Another tab saved invalid demo data. Reload this page to start a fresh workspace.', 'error')
//             return
//           }
//           dataRef.current = nextData
//           setData(nextData)
//           const currentAccount = nextData.users.find((item) => item.id === userId && item.active)
//           if (userId && !currentAccount) {
//             saveSession(null)
//             setUserId(null)
//             notify('This demo account was deactivated in another tab.', 'error')
//           }
//         } catch (error) {
//           console.error('Unable to sync GoodRoots data from another tab.', error)
//           notify('Changes from another tab could not be loaded.', 'error')
//         }
//       }

//       if (event.key === SESSION_STORAGE_KEY) {
//         const nextUser = dataRef.current.users.find((item) => item.id === event.newValue && item.active)
//         setUserId(nextUser?.id || null)
//       }
//     }

//     window.addEventListener('storage', syncStorage)
//     return () => window.removeEventListener('storage', syncStorage)
//   }, [notify, userId])

//   const commitData = useCallback((nextData) => {
//     dataRef.current = nextData
//     setData(nextData)
//     const warning = saveStoredApp(nextData)
//     if (warning) notify(warning, 'error')
//   }, [notify])

//   const runWorkflow = useCallback((workflow, successMessage) => {
//     if (!user) throw new Error('Please sign in before continuing.')
//     const nextData = workflow(dataRef.current, user)
//     commitData(nextData)
//     if (successMessage) notify(successMessage)
//     return nextData
//   }, [commitData, notify, user])

//   const login = useCallback(({ email, password }) => {
//     const normalizedEmail = email?.trim().toLowerCase()
//     if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail || '')) throw new Error('Enter a valid email address.')
//     if (!password) throw new Error('Enter your password.')
//     const account = dataRef.current.users.find((item) => item.email.toLowerCase() === normalizedEmail)
//     if (!account || account.password !== password) throw new Error('Email or password is incorrect.')
//     if (!account.active) throw new Error('This demo account is inactive. Ask the administrator to reactivate it.')
//     const sessionWarning = saveSession(account.id)
//     const safeAccount = publicUser(account)
//     setUserId(safeAccount.id)
//     if (sessionWarning) notify(sessionWarning, 'error')
//     else notify(`Welcome back, ${account.name.split(' ')[0]}!`)
//     return safeAccount
//   }, [notify])

//   const register = useCallback((accountDetails) => {
//     const values = {
//       ...accountDetails,
//       name: accountDetails.name?.trim(),
//       email: accountDetails.email?.trim().toLowerCase(),
//       organization: accountDetails.organization?.trim(),
//     }
//     validateAccount(values)
//     if (dataRef.current.users.some((item) => item.email.toLowerCase() === values.email)) {
//       throw new Error('An account with this email already exists.')
//     }

//     const newAccount = {
//       id: createId('user'),
//       name: values.name,
//       email: values.email,
//       password: values.password,
//       role: values.role,
//       organization: values.organization,
//       location: values.location?.trim() || 'Central District',
//       foodNeeds: values.role === 'charity' ? values.foodNeeds || ['Produce'] : [],
//       active: true,
//       createdAt: new Date().toISOString(),
//     }
//     commitData({ ...dataRef.current, users: [newAccount, ...dataRef.current.users] })
//     const sessionWarning = saveSession(newAccount.id)
//     setUserId(newAccount.id)
//     if (sessionWarning) notify(sessionWarning, 'error')
//     else notify('Your demo account is ready.')
//     return publicUser(newAccount)
//   }, [commitData, notify])

//   const logout = useCallback(() => {
//     const sessionWarning = saveSession(null)
//     setUserId(null)
//     if (sessionWarning) notify(sessionWarning, 'error')
//   }, [notify])

//   const dismissToast = useCallback(() => setToast(null), [])

//   const value = useMemo(() => ({
//     data,
//     user,
//     toast,
//     notify,
//     dismissToast,
//     login,
//     register,
//     logout,
//     runWorkflow,
//   }), [data, user, toast, notify, dismissToast, login, register, logout, runWorkflow])

//   return <AppContext.Provider value={value}>{children}</AppContext.Provider>
// }

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createId, roles } from "../data/demoData.js";
import {
  DATA_STORAGE_KEY,
  loadStoredApp,
  saveStoredApp,
} from "../utils/storage.js";
import { supabase } from "../lib/supabase.js";
import AppContext from "./appContext.js";

function publicUser(profile) {
  if (!profile) return null

  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    role: profile.role,
    organization: profile.organization_name,
    location: profile.address,
    foodNeeds: profile.food_needs || [],
    active: profile.is_active !== false,
  }
}

function validateAccount(account) {
  const { name, email, password, role, organization, foodNeeds } = account;

  if (!name?.trim()) throw new Error("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "")) {
    throw new Error("Enter a valid email address.");
  }
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters.");
  }

  if (!["donor", "charity", "volunteer"].includes(role)) {
    throw new Error("Choose a valid account role.");
  }

  if (!organization?.trim()) {
    throw new Error("Enter your organization or group name.");
  }

  if (
    role === "charity" &&
    (!Array.isArray(foodNeeds) || foodNeeds.length === 0)
  ) {
    throw new Error("Choose at least one preferred food category.");
  }
}

async function getUserProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) throw error;

  return publicUser(data);
}

export function AppProvider({ children }) {
  const [initialData] = useState(loadStoredApp);
  const [data, setData] = useState(initialData.data);
  const dataRef = useRef(data);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [toast, setToast] = useState(() =>
    initialData.warning
      ? { id: createId("toast"), message: initialData.warning, type: "error" }
      : null,
  );

  const notify = useCallback((message, type = "success") => {
    const id = createId("toast");

    setToast({ id, message, type });

    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 5000);
  }, []);

  // Check the saved Supabase session
  useEffect(() => {
    let active = true;
    let requestNumber = 0;

  
const loadProfile = async (authUser) => {
  const currentRequest = ++requestNumber

  if (!authUser) {
    if (active) {
      setUser(null)
      setAuthLoading(false)
    }
    return
  }

  try {
    const profile = await getUserProfile(authUser.id)

    if (!active || currentRequest !== requestNumber) return

    if (!profile.active) {
      setUser(null)

      notify(
        'Your account has been deactivated. Please contact an administrator.',
        'error'
      )

      await supabase.auth.signOut()
      return
    }

    setUser(profile)
  } catch (error) {
    console.error('Unable to load user profile:', error)

    if (active && currentRequest === requestNumber) {
      setUser(null)
      notify('Could not load your account information.', 'error')
      await supabase.auth.signOut()
    }
  } finally {
    if (active && currentRequest === requestNumber) {
      setAuthLoading(false)
    }
  }
}


    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error) {
        notify(error.message, "error");
        setAuthLoading(false);
        return;
      }

      loadProfile(data.session?.user || null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      setAuthLoading(true);

      // Load the profile after the auth event finishes
      Promise.resolve().then(() => {
        if (active) loadProfile(session?.user || null);
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [notify]);

  // Sync demo data between browser tabs
  useEffect(() => {
    const syncStorage = (event) => {
      if (event.key === DATA_STORAGE_KEY && event.newValue) {
        try {
          const nextData = JSON.parse(event.newValue);

          if (
            !Array.isArray(nextData.users) ||
            !Array.isArray(nextData.donations) ||
            !Array.isArray(nextData.requests) ||
            !Array.isArray(nextData.deliveries)
          ) {
            notify("Another tab saved invalid demo data.", "error");
            return;
          }

          dataRef.current = nextData;
          setData(nextData);
        } catch (error) {
          console.error("Unable to sync GoodRoots data:", error);
          notify("Changes from another tab could not be loaded.", "error");
        }
      }
    };

    window.addEventListener("storage", syncStorage);

    return () => window.removeEventListener("storage", syncStorage);
  }, [notify]);

  const commitData = useCallback(
    (nextData) => {
      dataRef.current = nextData;
      setData(nextData);

      const warning = saveStoredApp(nextData);

      if (warning) notify(warning, "error");
    },
    [notify],
  );

  const runWorkflow = useCallback(
    (workflow, successMessage) => {
      if (!user) throw new Error("Please sign in before continuing.");

      const nextData = workflow(dataRef.current, user);

      commitData(nextData);

      if (successMessage) notify(successMessage);

      return nextData;
    },
    [commitData, notify, user],
  );

  // Register with Supabase
  const register = useCallback(async (accountDetails) => {
    const values = {
      ...accountDetails,
      name: accountDetails.name?.trim(),
      email: accountDetails.email?.trim().toLowerCase(),
      organization: accountDetails.organization?.trim(),
      location: accountDetails.location?.trim(),
    };

    validateAccount(values);

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: values.name,
          role: values.role,
          organization: values.organization,
          location: values.location || "Central District",
          foodNeeds: values.role === "charity" ? values.foodNeeds : [],
        },
      },
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("Could not create your account. Please try again.");
    }

    // Email confirmation is enabled, so there may be no session yet
    if (!data.session) {
      return { confirmationRequired: true };
    }

    const profile = await getUserProfile(data.user.id);
    setUser(profile);

    return { confirmationRequired: false, user: profile };
  }, []);

  // Login with Supabase
 
const login = useCallback(async ({ email, password }) => {
  const normalizedEmail = email?.trim().toLowerCase()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail || '')) {
    throw new Error('Enter a valid email address.')
  }

  if (!password) throw new Error('Enter your password.')

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  })

  if (error) {
    if (error.message.toLowerCase().includes('email not confirmed')) {
      throw new Error('Please confirm your email before logging in.')
    }

    throw error
  }

  try {
    const profile = await getUserProfile(data.user.id)

    if (!profile.active) {
      await supabase.auth.signOut()
      setUser(null)

      throw new Error(
        'Your account has been deactivated. Please contact an administrator.'
      )
    }

    setUser(profile)
    notify(`Welcome back, ${profile.name.split(' ')[0]}!`)

    return profile
  } catch (profileError) {
    await supabase.auth.signOut()
    setUser(null)
    throw profileError
  }
}, [notify])


  // Logout from Supabase
  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      notify(error.message, "error");
      return;
    }

    setUser(null);
    notify("You have logged out successfully.");
  }, [notify]);

  const dismissToast = useCallback(() => setToast(null), []);

  const value = useMemo(
    () => ({
      data,
      user,
      authLoading,
      toast,
      notify,
      dismissToast,
      login,
      register,
      logout,
      runWorkflow,
    }),
    [
      data,
      user,
      authLoading,
      toast,
      notify,
      dismissToast,
      login,
      register,
      logout,
      runWorkflow,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
