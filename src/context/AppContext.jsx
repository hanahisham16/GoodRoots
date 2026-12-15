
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
  if (!profile) return null;

  return {
    id: profile.id,
    name: profile.full_name,
    email: profile.email,
    role: profile.role,
    organization: profile.organization_name,

    street: profile.street || "",
city: profile.city || "",
governorate: profile.governorate || "",

// Organization map coordinates
latitude: profile.latitude ?? null,
longitude: profile.longitude ?? null,

location:
  [profile.street, profile.city, profile.governorate]
    .filter(Boolean)
    .join(", ") || profile.address || "",

    foodNeeds: profile.food_needs || [],
    capacity: profile.capacity,
    pickupDays: profile.pickup_days,
    active: profile.is_active !== false,
  };
}

function validateAccount(account) {
  const {
    name,
    email,
    password,
    role,
    organization,
    foodNeeds,
    street,
    city,
    governorate,
  } = account;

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

  if (!street?.trim()) {
    throw new Error("Enter your street address.");
  }

  if (!city?.trim()) {
    throw new Error("Enter your city.");
  }

  if (!governorate?.trim()) {
    throw new Error("Enter your governorate.");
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

  const refreshUser = useCallback(async () => {
    if (!user?.id) return;

    const updatedProfile = await getUserProfile(user.id);
    setUser(updatedProfile);

    return updatedProfile;
  }, [user?.id]);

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
      const currentRequest = ++requestNumber;

      if (!authUser) {
        if (active) {
          setUser(null);
          setAuthLoading(false);
        }
        return;
      }

      try {
        const profile = await getUserProfile(authUser.id);

        if (!active || currentRequest !== requestNumber) return;

        if (!profile.active) {
          setUser(null);

          notify(
            "Your account has been deactivated. Please contact an administrator.",
            "error",
          );

          await supabase.auth.signOut();
          return;
        }

        setUser(profile);
      } catch (error) {
        console.error("Unable to load user profile:", error);

        if (active && currentRequest === requestNumber) {
          setUser(null);
          notify("Could not load your account information.", "error");
          await supabase.auth.signOut();
        }
      } finally {
        if (active && currentRequest === requestNumber) {
          setAuthLoading(false);
        }
      }
    };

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
      street: accountDetails.street?.trim(),
      city: accountDetails.city?.trim(),
      governorate: accountDetails.governorate?.trim(),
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
          street: values.street,
          city: values.city,
          governorate: values.governorate,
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
  const login = useCallback(
    async ({ email, password }) => {
      const normalizedEmail = email?.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail || "")) {
        throw new Error("Enter a valid email address.");
      }

      if (!password) throw new Error("Enter your password.");

      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("email not confirmed")) {
          throw new Error("Please confirm your email before logging in.");
        }

        throw error;
      }

      try {
        const profile = await getUserProfile(data.user.id);

        if (!profile.active) {
          await supabase.auth.signOut();
          setUser(null);

          throw new Error(
            "Your account has been deactivated. Please contact an administrator.",
          );
        }

        setUser(profile);
        notify(`Welcome back, ${profile.name.split(" ")[0]}!`);

        return profile;
      } catch (profileError) {
        await supabase.auth.signOut();
        setUser(null);
        throw profileError;
      }
    },
    [notify],
  );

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
      refreshUser,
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
      refreshUser,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
