import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { PosterLink } from "@/components/PosterLink";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/AuthProvider";
import { rememberSearch, searchResults } from "@/lib/search";
import { useCollection } from "@/lib/tmdb";

export function SearchPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const query = params.get("q")?.trim() || "";
  const [input, setInput] = useState(query);
  const { data = [], status } = useCollection("/search/multi", !!query, { query });
  const results = searchResults(data, query);

  useEffect(() => setInput(query), [query]);

  return (
    <main className="site-wrap catalog-page">
      <header className="page-heading">
        <h1>Search</h1>
        <form className="search-field" role="search" onSubmit={(event) => {
          event.preventDefault();
          rememberSearch(user?.id, input);
          setParams(input.trim() ? { q: input.trim() } : {});
        }}>
          <Input type="search" aria-label="Search movies and series" placeholder="Find a movie or series" value={input} onChange={(event) => setInput(event.target.value)} />
          <Button type="submit"><Search /> Search</Button>
        </form>
      </header>
      <div className="section-line"><h2 className="section-heading">Movies & TV</h2>
        {query && status === "success" && <span className="search-summary">{results.length} {results.length === 1 ? "title" : "titles"}</span>}
      </div>
      {!query ? <p className="state-panel">Enter a title to search the catalog.</p>
        : status === "pending" ? <p className="state-panel" role="status">Searching…</p>
        : status === "error" && !results.length ? <p className="state-panel" role="status">Search is temporarily unavailable.</p>
        : results.length === 0 ? <p className="state-panel">No titles found for “{query}”.</p>
        : <div className="poster-grid">{results.map((item) => <PosterLink key={`${item.media_type}-${item.id}`} item={item} />)}</div>}
    </main>
  );
}
