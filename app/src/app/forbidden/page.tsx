import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="typo-h1">Accès refusé</h1>
        <p className="text-muted-foreground max-w-md">
          Votre compte n&apos;est pas autorisé à accéder au backoffice. Si vous
          pensez qu&apos;il s&apos;agit d&apos;une erreur, contactez un
          administrateur.
        </p>
      </div>
      <form action="/auth/logout" method="post">
        <Button type="submit" variant="outline">
          Se déconnecter
        </Button>
      </form>
      <Link
        href="/auth/login"
        className="text-muted-foreground text-sm underline-offset-4 hover:underline"
      >
        Retour à la page de connexion
      </Link>
    </main>
  );
}
