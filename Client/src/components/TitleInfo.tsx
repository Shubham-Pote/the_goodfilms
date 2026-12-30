import type { TitleDetails } from "@/lib/title";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-zinc-800/60 py-4">
      <div className="text-xs uppercase tracking-widest text-zinc-500">{label}</div>
      <div>{children || "-"}</div>
    </div>
  );
}

function money(amount?: number) {
  return amount && amount > 0 ? `$${amount.toLocaleString()}` : "-";
}

export function TitleInfo({ details, type, year, runtimeLabel }: {
  details: TitleDetails;
  type: string;
  year: string | number;
  runtimeLabel: string;
}) {
  const cast = details?.credits?.cast ?? [];
  const crew = details?.credits?.crew ?? [];
  const tv = type === "tv";
  const people = tv ? details.created_by : crew.filter((person) => person.job === "Director");

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <h3 className="text-xl font-semibold">Cast</h3>
        {cast.length === 0 ? (
          <div className="text-zinc-500">No cast data.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {cast.slice(0, 12).map((member) => (
              <div key={member.id} className="flex flex-col items-center text-center gap-2">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700">
                  {member.profile_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w185${member.profile_path}`}
                      alt={member.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : null}
                </div>
                <div className="text-sm font-semibold text-white truncate w-full">
                  {member.name}
                </div>
                <div className="text-xs text-zinc-400 truncate w-full">
                  {member.character}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2">
        <h3 className="text-xl font-semibold">Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 text-sm text-zinc-300 mt-4">
          <Field label={tv ? "Created By" : "Director"}>{people?.map((person) => person.name).join(", ")}</Field>
          <Field label="Release Year">{year}</Field>
          <Field label="Status">{details.status}</Field>
          <Field label="Genres">{details.genres?.map((genre) => genre.name).join(" \u00b7 ")}</Field>
          {tv ? (
            <>
              <Field label="Episodes">
                {details.number_of_episodes && `${details.number_of_episodes} across ${details.number_of_seasons || 1} season(s)`}
              </Field>
              <Field label="Network">{details.networks?.[0]?.name}</Field>
            </>
          ) : (
            <>
              <Field label="Runtime">{runtimeLabel}</Field>
              <Field label="Budget">{money(details.budget)}</Field>
              <Field label="Revenue">{money(details.revenue)}</Field>
            </>
          )}
          <Field label="Production">{details.production_companies?.slice(0, 3).map((company) => company.name).join(", ")}</Field>
          <Field label="Homepage">
            {details.homepage && /^https?:\/\//i.test(details.homepage) && (
              <a href={details.homepage} className="text-red-400 hover:underline" target="_blank" rel="noreferrer">Visit site</a>
            )}
          </Field>
        </div>
      </div>
    </section>
  );
}
