"use client";
import { useState } from "react";
import { AfghanistanMap } from "@laal/afghanistan-svg-map/react";

export default function ClientMap() {
  const [selected, setSelected] = useState("AF-KAN");
  return (
    <>
      <p data-testid="selected">Selected: {selected}</p>
      <AfghanistanMap
        idPrefix="client-"
        size="responsive"
        selected={selected}
        onProvinceClick={(p) => setSelected(p.code)}
      />
    </>
  );
}
