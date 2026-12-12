"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { FormField } from "./form-field";

type AuthFormProps = {
  mode: "login" | "register";
};

export function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      if (isRegister) {
        if (name.length < 2) {
          throw new Error("Please enter your full name.");
        }

        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName: name });
        await setDoc(doc(db, "users", credential.user.uid), {
          name,
          email: email.toLowerCase(),
          role: "ADOPTER",
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        router.replace("/dashboard");
        router.refresh();
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error
        ? String(error.code)
        : "";

      if (code === "auth/email-already-in-use") {
        setErrorMessage("An account with this email already exists.");
      } else if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") {
        setErrorMessage("Email or password is incorrect.");
      } else if (code === "auth/invalid-email") {
        setErrorMessage("Please enter a valid email address.");
      } else if (code === "auth/weak-password") {
        setErrorMessage("Password must be at least 6 characters.");
      } else if (code === "auth/too-many-requests") {
        setErrorMessage("Too many attempts. Please wait and try again.");
      } else {
        setErrorMessage(error instanceof Error ? error.message : "The request could not be completed.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {isRegister && (
        <FormField
          label="Full name"
          name="name"
          type="text"
          placeholder="Your name"
          autoComplete="name"
          required
        />
      )}
      <FormField
        label="Email address"
        name="email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        required
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        placeholder={isRegister ? "At least 12 characters" : "Enter your password"}
        autoComplete={isRegister ? "new-password" : "current-password"}
        minLength={isRegister ? 12 : undefined}
        maxLength={72}
        required
      />
      {isRegister && (
        <p className="rounded-xl bg-[#f5f4ed] px-4 py-3 text-sm leading-6 text-[#68736f]">
          New accounts start as adopters. Shelter and system administrator accounts must be provisioned by an administrator.
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="rounded-xl bg-[#fff0ed] px-4 py-3 text-sm leading-6 text-[#a13c2b]">
          {errorMessage}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait..." : isRegister ? "Create account" : "Log in"}
      </Button>
      <p className="text-center text-sm text-[#68736f]">
        {isRegister ? "Already have an account?" : "New to PawConnect?"}{" "}
        <Link href={isRegister ? "/login" : "/register"} className="font-bold text-[#1e6b55] underline underline-offset-4">
          {isRegister ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
