import { Suspense } from "react";
import { safeNext } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Sign up · Marketplace" };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6 px-6 py-12">
      <h1 className="text-2xl font-bold">Create an account</h1>
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const sp = await searchParams;
  return <SignupForm next={safeNext(typeof sp.next === "string" ? sp.next : "/")} />;
}
