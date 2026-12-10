"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { isSearchResponse, nextUtcDayStart, type SearchResponse } from "../lib/youtube";
import { sortVideos, type VideoSortMode } from "../lib/video-sort";
import { VideoResultsTable } from "./video-results-table";

export function VideoSearch() {
  const formRef = useRef<HTMLFormElement>(null);
  const filtersRef = useRef<HTMLDetailsElement>(null);
  const nativeInvalidPending = useRef(false);
  const [criteriaCount, setCriteriaCount] = useState(0);
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const filterNames = ["after", "before", "min_views", "max_subscribers", "min_duration_minutes"];

  function updateCriteriaCount() {
    const form = formRef.current;
    if (!form) return;
    setCriteriaCount(filterNames.filter(name => (form.elements.namedItem(name) as HTMLInputElement)?.value !== "").length);
  }

  useEffect(() => {
    updateCriteriaCount();
    // pageshow also covers restoration from the browser back/forward cache.
    window.addEventListener("pageshow", updateCriteriaCount);
    return () => window.removeEventListener("pageshow", updateCriteriaCount);
  }, []);

  function fieldError(name: string) {
    return invalidField === name ? { "aria-invalid": true as const, "aria-errormessage": "search-error" } : {};
  }

  function failValidation(name: string, message: string) {
    const field = formRef.current?.elements.namedItem(name) as HTMLInputElement | null;
    if (field && filtersRef.current?.contains(field)) filtersRef.current.open = true;
    setInvalidField(name);
    setError(message);
    field?.focus();
  }

  function handleInvalid(event: FormEvent<HTMLFormElement>) {
    // Native validation runs before submit, including inside a closed details.
    event.preventDefault();
    if (nativeInvalidPending.current) return;
    nativeInvalidPending.current = true;
    const field = event.target as HTMLInputElement;
    failValidation(field.name, field.validationMessage || "Vérifiez ce champ avant de rechercher.");
    setTimeout(() => { nativeInvalidPending.current = false; }, 0);
  }

  const [result, setResult] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const paginationFocus = useRef(false);
  const paginationButton = useRef<HTMLButtonElement>(null);
  const paginationSummary = useRef<HTMLParagraphElement>(null);
  const [accepted, setAccepted] = useState(false);
  const inFlight = useRef(false);
  const criteria = useRef<Record<string, string> | null>(null);
  const pagesLoaded = useRef(0);
  const [pages, setPages] = useState(0);
  const [continuationBlocked, setContinuationBlocked] = useState(false);
  const [sortMode, setSortMode] = useState<VideoSortMode>("relevance");
  const displayedVideos = sortVideos(result?.items ?? [], sortMode);

  useEffect(() => {
    if (pages === 2 && paginationFocus.current) {
      paginationSummary.current?.focus();
      paginationFocus.current = false;
    }
  }, [pages]);

  useEffect(() => {
    if (!loading) return;
    // A user moving elsewhere during continuation keeps their chosen focus.
    function cancelRestoration(event: Event) {
      if (event.target !== paginationButton.current) paginationFocus.current = false;
    }
    document.addEventListener("pointerdown", cancelRestoration);
    document.addEventListener("focusin", cancelRestoration);
    return () => {
      document.removeEventListener("pointerdown", cancelRestoration);
      document.removeEventListener("focusin", cancelRestoration);
    };
  }, [loading]);

  async function load(params: Record<string, string>, append: boolean) {
    if (inFlight.current || (append && pagesLoaded.current !== 1)) return;
    inFlight.current = true;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/videos/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok) {
        const code = body.error?.code;
        if (append && ["invalid_page_token", "daily_limit_reached", "youtube_quota_exceeded"].includes(code)) {
          setContinuationBlocked(true);
        }
        setError(`${body.error?.message ?? "La recherche a échoué."} Une tentative peut avoir été consommée ; le solde YouFinder est inconnu. Aucune nouvelle tentative automatique.`);
      } else if (!isSearchResponse(body) || body.page_number !== (append ? 2 : 1)) {
        setError("Réponse de recherche invalide. Une tentative peut avoir été consommée et le solde YouFinder est inconnu.");
      } else {
        const repeated = append && body.next_page_token === params.page_token;
        if (repeated) setError("Jeton de continuation répété : parcours arrêté.");
        pagesLoaded.current = append ? 2 : 1;
        setPages(pagesLoaded.current);
        setResult(previous => {
          const incoming = append && previous ? [...previous.items, ...body.items] : body.items;
          const seen = new Set<string>();
          const items = incoming.filter(item => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
          return {
            ...body, items,
            next_page_token: append ? null : body.next_page_token,
            next_page_signature: append ? null : body.next_page_signature,
            examined_count: body.examined_count + (append ? previous?.examined_count ?? 0 : 0),
            retained_count: body.retained_count + (append ? previous?.retained_count ?? 0 : 0),
            filtered_out_count: body.filtered_out_count + (append ? previous?.filtered_out_count ?? 0 : 0),
            omitted_count: body.omitted_count + (append ? previous?.omitted_count ?? 0 : 0),
          };
        });
      }
    } catch {
      setError("Connexion à l’application impossible. Une tentative peut avoir été consommée ; le solde YouFinder est inconnu. Aucune nouvelle tentative automatique.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }

  async function loadNext() {
    if (!accepted || !result?.next_page_token || !criteria.current || continuationBlocked
      || result.searches_remaining === 0 || pagesLoaded.current !== 1) return;
    const params = {
      ...criteria.current,
      page_token: result.next_page_token,
      page_signature: result.next_page_signature!,
    };
    await load(params, true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !accepted) return;
    const form = new FormData(event.currentTarget);
    const q = String(form.get("q") ?? "").trim();
    const after = String(form.get("after") ?? "");
    const before = String(form.get("before") ?? "");
    setError(null);
    setInvalidField(null);
    updateCriteriaCount();
    if (!q || q.length > 200 || (after && before && after > before)) {
      failValidation(!q || q.length > 200 ? "q" : "before", "Saisissez un mot-clé de 1 à 200 caractères et des dates dans l’ordre chronologique.");
      return;
    }
    const params: Record<string, string> = { q };
    if (after) params.published_after = `${after}T00:00:00Z`;
    if (before) {
      try {
        params.published_before = nextUtcDayStart(before);
      } catch {
        failValidation("before", "Saisissez une date de fin UTC valide.");
        return;
      }
    }
    for (const name of ["min_views", "max_subscribers", "min_duration_minutes"]) {
      const value = String(form.get(name) ?? "");
      if (value && !/^[0-9]+$/.test(value)) {
        failValidation(name, "Les filtres doivent être des entiers positifs ou nuls.");
        return;
      }
      if (value) params[name] = value;
    }
    criteria.current = params;
    pagesLoaded.current = 0;
    setPages(0);
    setResult(null);
    setContinuationBlocked(false);
    await load(params, false);
  }

  // Aucun appel au montage, stockage du formulaire ou rechargement automatique.
  return (
    <section aria-label="Recherche de vidéos YouTube">
      <form ref={formRef} onSubmit={submit} onInvalidCapture={handleInvalid} onInput={updateCriteriaCount} onChange={updateCriteriaCount} aria-label="Rechercher des vidéos" aria-describedby={error ? "search-error" : undefined} className="grid gap-2 rounded-xl border border-neutral-700 p-3">
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="grid min-w-0 gap-1">Mot-clé<input {...fieldError("q")} name="q" aria-describedby="keyword-help" required maxLength={200} autoComplete="off" className="rounded bg-neutral-800 px-3" /></label>
          <button disabled={loading || !accepted} type="submit" className="primary-button" aria-describedby="search-cost">{loading && !result ? "Recherche en cours…" : "Rechercher sur YouTube"}</button>
        </div>
        <span id="keyword-help" className="sr-only">1 à 200 caractères.</span>
        <span id="search-cost" hidden>Une tentative YouFinder par page demandée, même en cas d’erreur.</span>
        <details ref={filtersRef} className="advanced-filters min-w-0">
          <summary className="min-h-12 cursor-pointer rounded py-3 text-sm font-semibold">Filtres avancés — {criteriaCount} {criteriaCount === 1 ? "critère renseigné" : "critères renseignés"}</summary>
          <span id="date-help" hidden>Dates de publication en UTC. Le jour de fin est inclus.</span>
          <span id="subscriber-notice" hidden>Le filtre utilise le nombre public d’abonnés, arrondi vers le bas par YouTube à trois chiffres significatifs.</span>
          <span id="duration-notice" hidden>Ce filtre exclut les directs en cours et programmés.</span>
          <span id="missing-filter-data" hidden>Une vidéo est exclue si cette donnée est indisponible.</span>
          <fieldset className="min-w-0 space-y-3 rounded-xl border border-neutral-700 p-3">
            <legend className="px-2 font-semibold">Filtres avancés — facultatifs</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-2">Publié à partir du<input type="date" aria-describedby="date-help" {...fieldError("after")} name="after" className="rounded bg-neutral-800 p-3" /></label>
              <label className="grid gap-2">Publié jusqu’au<input type="date" aria-describedby="date-help" {...fieldError("before")} name="before" className="rounded bg-neutral-800 p-3" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="grid gap-2">Vues minimum<input type="number" {...fieldError("min_views")} name="min_views" min="0" step="1" aria-describedby="missing-filter-data" className="rounded bg-neutral-800 p-3" /></label>
              <label className="grid gap-2">Abonnés maximum<input type="number" {...fieldError("max_subscribers")} name="max_subscribers" min="0" step="1" aria-describedby="subscriber-notice missing-filter-data" className="rounded bg-neutral-800 p-3" /></label>
              <label className="grid gap-2">Durée minimum (minutes)<input type="number" {...fieldError("min_duration_minutes")} name="min_duration_minutes" min="0" step="1" aria-describedby="duration-notice missing-filter-data" className="rounded bg-neutral-800 p-3" /></label>
            </div>
          </fieldset>
        </details>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <label className="flex items-start gap-3 py-2 min-w-0 flex-1 basis-64 text-sm"><input type="checkbox" name="consent" required checked={accepted} onChange={event => setAccepted(event.target.checked)} className="mt-1" /><span>J’accepte la <a className="underline" href="/confidentialite" target="_blank" rel="noopener noreferrer">politique de confidentialité</a> et les <a className="underline" href="/conditions" target="_blank" rel="noopener noreferrer">conditions d’utilisation</a>, y compris les <a className="underline" href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">conditions YouTube</a>.</span></label>
          <a href="https://www.youtube.com/" className="block max-w-full shrink-0" aria-label="Développé avec YouTube">
            <img src="/developed-with-youtube.png" alt="Developed with YouTube" width={700} height={250} className="w-[233px]" />
          </a>
        </div>
      </form>
      <p role="status" className={loading ? "mt-3 text-sm text-neutral-300" : "sr-only"}>
        {loading ? result ? "Chargement de la deuxième page…" : "Recherche auprès de YouTube…" : !error && pages === 1 ? "Première page chargée." : ""}
      </p>
      {error && <p id="search-error" role="alert" className="mt-3 rounded-xl border border-red-400 bg-neutral-900 p-4">{error}</p>}
      {result && (
        <section className="mt-3 grid gap-2" aria-labelledby="video-results-heading" aria-describedby="results-notice">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-label="Organisation et pagination des résultats">
            <h2 id="video-results-heading" className="text-xl font-semibold">Résultats</h2>
            <p ref={paginationSummary} tabIndex={-1} className="rounded text-sm focus:outline-2 focus:outline-white">Page {pages} / 2</p>
            <label className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-sm sm:ml-auto">
              <span>Trier</span>
              <select value={sortMode} onChange={event => setSortMode(event.target.value as VideoSortMode)}
                aria-label="Trier les vidéos chargées" aria-describedby="local-sort-notice" className="rounded bg-neutral-800 px-2">
                <option value="relevance">Pertinence YouTube</option>
                <option value="date-desc">Plus récentes d’abord</option>
                <option value="date-asc">Plus anciennes d’abord</option>
              </select>
            </label>
            {pages === 1 && result.next_page_token && <button type="button" ref={paginationButton} onClick={event => { paginationFocus.current = event.currentTarget === document.activeElement; void loadNext(); }}
              disabled={loading || !accepted || continuationBlocked || result.searches_remaining === 0}
              aria-describedby="continuation-cost" className="primary-button">Charger la suite</button>}
          </div>
          <p id="results-notice" className="sr-only">{result.notice}</p>
          <p id="local-sort-notice" className="sr-only">Tri local des vidéos chargées. Dates inconnues en dernier.</p>
          <p id="continuation-cost" className="sr-only">Une tentative YouFinder, même en cas d’erreur. La suite reprend les critères soumis.</p>
          {result.searches_remaining === 0 && (
            <p className="text-sm text-neutral-300">Plafond quotidien YouFinder atteint.</p>
          )}
          {result.searches_remaining !== 0 && continuationBlocked && (
            <p className="text-sm text-neutral-300">Suite bloquée. Lancez une nouvelle recherche pour reprendre.</p>
          )}
          <div aria-busy={loading}>
            {result.items.length === 0 ? <p className="panel">Aucune vidéo ne correspond aux critères parmi les vidéos examinées.</p> : <VideoResultsTable videos={displayedVideos} labelledBy="video-results-heading" />}
          </div>
        </section>
      )}
    </section>
  );
}
