import "@fontsource/montserrat/latin-700.css";
import "@fontsource/montserrat/cyrillic-700.css";
import "@fontsource/rubik/latin-500.css";
import "@fontsource/rubik/cyrillic-500.css";
import "@fontsource/playfair-display/latin-700.css";
import "@fontsource/playfair-display/cyrillic-700.css";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/caveat/cyrillic-700.css";
import "@fontsource/pacifico/latin-400.css";
import "@fontsource/pacifico/cyrillic-400.css";

export const files = [
  [
    new URL(
      "@fontsource/montserrat/files/montserrat-latin-700-normal.woff2",
      import.meta.url,
    ).href,
    new URL(
      "@fontsource/montserrat/files/montserrat-cyrillic-700-normal.woff2",
      import.meta.url,
    ).href,
  ],
  [
    new URL(
      "@fontsource/rubik/files/rubik-latin-500-normal.woff2",
      import.meta.url,
    ).href,
    new URL(
      "@fontsource/rubik/files/rubik-cyrillic-500-normal.woff2",
      import.meta.url,
    ).href,
  ],
  [
    new URL(
      "@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2",
      import.meta.url,
    ).href,
    new URL(
      "@fontsource/playfair-display/files/playfair-display-cyrillic-700-normal.woff2",
      import.meta.url,
    ).href,
  ],
  [
    new URL(
      "@fontsource/caveat/files/caveat-latin-700-normal.woff2",
      import.meta.url,
    ).href,
    new URL(
      "@fontsource/caveat/files/caveat-cyrillic-700-normal.woff2",
      import.meta.url,
    ).href,
  ],
  [
    new URL(
      "@fontsource/pacifico/files/pacifico-latin-400-normal.woff2",
      import.meta.url,
    ).href,
    new URL(
      "@fontsource/pacifico/files/pacifico-cyrillic-400-normal.woff2",
      import.meta.url,
    ).href,
  ],
] as const;
