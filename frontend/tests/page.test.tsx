import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "../src/app/page";

describe("Accueil", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("présente un accueil compact et ne recherche pas au montage ou remontage", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const page = render(<Home />);
    const heading = screen.getByRole("heading", { level: 1, name: "YouFinder" });
    expect(heading).toHaveClass("sr-only");
    const banner = within(heading.closest("header")!).getByRole("presentation");
    expect(banner).toHaveAttribute("src", "/images/youfinder-neon-banner.png");
    expect(banner).toHaveAttribute("alt", "");
    expect(banner).toHaveAttribute("width", "2172");
    expect(banner).toHaveAttribute("height", "724");
    expect(screen.queryByText(/Recherche non exhaustive|Solde interne|Résultats mis à jour/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByText(/Filtres avancés — 0/).closest("details")).not.toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Rechercher sur YouTube" })).toHaveAccessibleDescription(/Une tentative YouFinder par page demandée, même en cas d’erreur/);
    const form = screen.getByRole("form", { name: "Rechercher des vidéos" });
    expect(within(heading.closest("header")!).queryByRole("link", { name: "Développé avec YouTube" })).not.toBeInTheDocument();
    expect(within(form).getByRole("link", { name: "Développé avec YouTube" })).toHaveAttribute("href", "https://www.youtube.com/");
    expect(screen.getByText(/Une tentative YouFinder par page demandée/)).not.toBeVisible();
    page.unmount();
    render(<Home />);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("permet de consulter le health check via le proxy frontend", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: "Vérifier l’état de l’API" })).toHaveAttribute("href", "/api/health");
  });
});
