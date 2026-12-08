import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Who?</h1>
      <p className="mt-2 text-zinc-400">Only Michael and Sara live here.</p>
      <Link href="/" className="mt-6 inline-block underline">Go home</Link>
    </main>
  );
}
