// A Server Component: renders the React map on the server. The component's
// module is marked "use client", so it is server-rendered here and hydrated
// in the browser.
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";
import ClientMap from "./client-map";

export default function Page() {
  return (
    <main>
      <h1>@laal/afghanistan-svg-map in the Next.js App Router</h1>
      <section id="server-map">
        <h2>Rendered from a Server Component</h2>
        <AfghanistanMap
          lang="fa"
          size="responsive"
          showLabels
          capitals
          values={{ "AF-KAB": 10, "AF-HER": 6, "AF-BAL": 4 }}
        />
      </section>
      <section id="client-map">
        <h2>Interactive (Client Component with handlers)</h2>
        <ClientMap />
      </section>
    </main>
  );
}
