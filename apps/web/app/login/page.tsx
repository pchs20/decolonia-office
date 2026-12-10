import { redirect } from "next/navigation";
import { signIn } from "@/auth";
import { isDevLoginEnabled } from "@/lib/dev-login";
import { runDevLogin } from "@/lib/dev-login-action";
import { LoginForm } from "@/presentation/components/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const accessDenied = error === "AccessDenied";

  const action = async () => {
    "use server";
    await signIn("google", { redirectTo: "/" });
  };

  // Local development only: the action does not exist unless dev login is enabled.
  const devLoginAction = isDevLoginEnabled()
    ? async () => {
        "use server";
        await runDevLogin({ signIn, redirect });
      }
    : undefined;

  return <LoginForm accessDenied={accessDenied} action={action} devLoginAction={devLoginAction} />;
}


