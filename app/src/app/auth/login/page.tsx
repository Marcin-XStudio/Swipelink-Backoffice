import { LoginForm } from "./_/_components/login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="typo-h2">Swipelink Backoffice</h1>
        <p className="text-muted-foreground text-sm">
          Connectez-vous pour accéder au backoffice.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}
