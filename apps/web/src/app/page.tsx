import { Card } from "@tiguidou/ui";

export default function HomePage() {
  return (
    <>
      <h1 className="mt-8 font-display text-4xl leading-tight font-bold text-indigo">
        Vise NCLC&nbsp;10. Le reste, c’est tiguidou.
      </h1>
      <p className="mt-4 text-lg">
        Prépare ton TCF ou ton TEF Canada face à un examinateur IA, plutôt qu’en récitant des sujets par cœur.
      </p>
      <Card className="mt-8">
        <h2 className="font-display text-xl font-semibold text-indigo">Diagnostic NCLC gratuit</h2>
        <p className="mt-2">Bientôt disponible.</p>
      </Card>
    </>
  );
}
