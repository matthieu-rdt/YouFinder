import Image from "next/image";
import { VideoSearch } from "../components/video-search";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-2 sm:px-6">
      <header className="mb-1">
        <h1 className="sr-only">YouFinder</h1>
        <Image
          src="/images/youfinder-neon-banner.png"
          alt=""
          width={2172}
          height={724}
          unoptimized
          loading="eager"
          className="h-auto w-full object-contain"
        />
      </header>
      <VideoSearch />
      <footer className="mt-3 flex flex-wrap gap-5 border-t border-neutral-700 pt-5 text-sm text-neutral-300">
        <a className="underline" href="https://www.youtube.com/">Données : YouTube</a>
        <a className="underline" href="/confidentialite">Confidentialité</a>
        <a className="underline" href="/conditions">Conditions d’utilisation</a>
        <a className="underline" href="/api/health">Vérifier l’état de l’API</a>
      </footer>
    </main>
  );
}
