"use client"

import { useState } from "react";
import BackgroundSelector from "@/components/ui/BackgroundSelector";
import { supabase } from "@/lib/supabase-client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, } from "@/components/ui/card";
import { z } from "zod";

const loginschema = z.object({
  email: z.string().email("Enter Email"),
  password: z.string().min(8, "Password must be 8 characters or more")
});
const signupschema = loginschema.extend({
  username: z.string().min(5, "Username must be at least 5 letters long"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, { 
  message: "Password does not match", path: ["confirmPassword"], 
});
export default function Home() {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const router = useRouter();

 async function signup() {
  const result = signupschema.safeParse({
    username,
    email,
    password,
    confirmPassword,
  });

  if (!result.success) {
    const newErrors = {};

    result.error.issues.forEach((issue) => {
      newErrors[issue.path[0]] = issue.message;
    });

    setErrors(newErrors);
    return;
  }

setErrors({});

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: username,
      },
    },
  });

  setPassword("")
  setConfirmPassword("");

  if (error) {
    console.log(error.message);
    return;
  }

  console.log("Signup worked");
  setMode("login");
}
async function login() {
  const result = loginschema.safeParse({
    email,
    password,
  });
  if (!result.success) {
    const newErrors = {};

    result.error.issues.forEach((issue) => {
      newErrors[issue.path[0]] = issue.message;
    });

    setErrors(newErrors);
    return;
  }

setErrors({});

  const { error } = await supabase.auth.signInWithPassword({
    email: result.data.email,
    password: result.data.password,
  });

  setPassword("");

  if (error) {
    console.log(error.message);
    return;
  }

  console.log("Login worked");
  router.push("/");
}
  return (
  <BackgroundSelector>
    <div className="flex min-h-screen items-center justify-center">
      <Card className="w-[350px]">
        <CardHeader>
          <CardTitle>
            {mode === "login" ? "Login" : "Signup"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
        {mode === "signup" && (
          <>
            <Input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            />
            {errors.username && (
              <p className="text-sm text-red-500">
                {errors.username}
            </p>
            )}
          </>
        )}
        <Input
          placeholder="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errors.email && (
          <p className="text-sm text-red-500">
          {errors.email}
          </p>
        )}
        <div className="relative">
          <Input
            placeholder="Password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pr-20"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 hover:text-gray-900"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        {errors.password && (
          <p className="text-sm text-red-500">
            {errors.password}
          </p>
        )}
        {mode === "signup" && (
          <>
            <div className="relative">
              <Input
                placeholder="Confirm Password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="pr-20"
              />
              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-500 hover:text-gray-900"
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-sm text-red-500">
                {errors.confirmPassword}
              </p>
            )}
          </>
        )}
        <Button
          className="w-full"
          onClick={mode === "login" ? login : signup}
        >
          {mode === "login" ? "Login" : "Signup"}
        </Button>
        <Button
            variant="outline"
            className="w-full"
            onClick={() =>
                setMode(mode === "login" ? "signup" : "login")
            }
            >
            Switch to {mode === "login" ? "Signup" : "Login"}
        </Button>
        <Button
            variant="outline"
            className="w-full"
            onClick={() => router.push("/")}>
            Back to Main Page
        </Button>
        </CardContent>
      </Card>
    </div>
  </BackgroundSelector>
  );
}