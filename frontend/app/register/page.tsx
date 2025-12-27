"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { authApi } from "@/src/services/api.client";
import { authStore } from "@/src/store/auth.store";
import { LoginResponse } from "@/src/types";

export default function RegisterPage() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
    fullName?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const validateForm = () => {
    const newErrors: {
      email?: string;
      password?: string;
      confirmPassword?: string;
      fullName?: string;
    } = {};

    if (!email) {
      newErrors.email = "email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "invalid email format";
    }

    if (!fullName) {
      newErrors.fullName = "full name is required";
    } else if (fullName.length < 2) {
      newErrors.fullName = "full name must be at least 2 characters";
    }

    if (!password) {
      newErrors.password = "password is required";
    } else if (password.length < 6) {
      newErrors.password = "password must be at least 6 characters";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "please confirm your password";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) return;

    try {
      setIsLoading(true);

      const response = await authApi.post<LoginResponse>("/auth/register", {
        email,
        password,
        full_name: fullName,
      });

      // save tokens and user
      authStore.saveToken(
        response.data.access_token,
        response.data.refresh_token
      );
      authStore.setUser(response.data.user);

      // redirect to dashboard
      router.push("/dashboard");
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string; message?: string } };
        message?: string;
      };
      console.error("registration failed:", err);
      setError(
        error.response?.data?.detail ||
          error.response?.data?.message ||
          error.message ||
          "registration failed"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-semibold mb-2">create account</h1>
          <p className="text-gray-600">sign up for e-commerce admin</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-medium mb-2"
            >
              full name
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={`w-full px-4 py-3 border ${
                errors.fullName ? "border-red-500" : "border-black"
              } focus:outline-none focus:ring-2 focus:ring-black`}
              disabled={isLoading}
              placeholder="john doe"
            />
            {errors.fullName && (
              <p className="mt-1 text-sm text-red-500">{errors.fullName}</p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-2">
              email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-4 py-3 border ${
                errors.email ? "border-red-500" : "border-black"
              } focus:outline-none focus:ring-2 focus:ring-black`}
              disabled={isLoading}
              placeholder="you@example.com"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-500">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium mb-2"
            >
              password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full px-4 py-3 border ${
                errors.password ? "border-red-500" : "border-black"
              } focus:outline-none focus:ring-2 focus:ring-black`}
              disabled={isLoading}
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-500">{errors.password}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium mb-2"
            >
              confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`w-full px-4 py-3 border ${
                errors.confirmPassword ? "border-red-500" : "border-black"
              } focus:outline-none focus:ring-2 focus:ring-black`}
              disabled={isLoading}
              placeholder="••••••••"
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-sm text-red-500">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          {error && (
            <div className="p-4 border border-red-500 bg-red-50">
              <p className="text-sm text-red-500">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-black text-white hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <LoadingSpinner size="sm" />
                <span>creating account...</span>
              </>
            ) : (
              "create account"
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            already have an account?{" "}
            <a href="/login" className="text-black font-medium hover:underline">
              sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
