// The framework-agnostic string API, rendered on the server.
import { createMap } from "@laal/afghanistan-svg-map";

export default function StringPage() {
  return <div id="string-map" dangerouslySetInnerHTML={{ __html: createMap({ lang: "ps", size: "responsive" }) }} />;
}
