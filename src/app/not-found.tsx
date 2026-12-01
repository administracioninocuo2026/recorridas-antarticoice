import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap">
      <h1>No encontramos esa recorrida</h1>
      <p><Link href="/">Volver al inicio</Link></p>
    </main>
  );
}
