# Source data

`ne_10m_admin_1_afghanistan.geojson` holds the 34 Afghan features of
[Natural Earth](https://www.naturalearthdata.com/) **1:10m Cultural Vectors – Admin 1 – States, Provinces**
(`ne_10m_admin_1_states_provinces`, from https://github.com/nvkelso/natural-earth-vector),
with properties trimmed to `adm1_code`, `iso_3166_2`, `name`, `name_alt`, `wikidataid`,
`ne_id`, `latitude`, `longitude`. Geometry is unchanged.

Natural Earth is in the **public domain** ("Made with Natural Earth").

Known quirks of the source (handled in `scripts/build-data.mjs`):

| adm1_code | Natural Earth says | Actually |
| :--- | :--- | :--- |
| AFG-1769 | Parwan (AF-PAR) | Panjshir (AF-PAN) |
| AFG-1753 | Uruzgan (AF-URU) | Daykundi (AF-DAY) |
| AFG-1759 | Paktika (AF-PIA) | Paktika (AF-PKA) |
| AFG-3413 | Paktya (AF-PKA) | Paktia (AF-PIA) |

These were checked by overlaying the shapes on geoBoundaries' AFG ADM1 layer,
which names all 34 provinces.
