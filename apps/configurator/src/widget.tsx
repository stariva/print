import { createRoot } from "react-dom/client";
import { App } from "./main";
import { fonts, weights } from "./config/pricingConfig";
import { files } from "./fonts";

files.forEach((pair, i) =>
  pair.forEach((url, j) => {
    document.fonts.add(
      new FontFace(fonts[i], "url(" + url + ")", {
        weight: String(weights[i]),
        unicodeRange: j ? "U+0400-052F" : "U+0000-024F",
      }),
    );
  }),
);
class PrintDesigner extends HTMLElement {
  private root?: ReturnType<typeof createRoot>;
  connectedCallback() {
    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/print-widget/widget.css";
    const host = document.createElement("div");
    host.className = "embedded";
    shadow.replaceChildren(css, host);
    this.root = createRoot(host);
    this.root.render(
      <App
        scope={shadow}
        onAdd={(item) =>
          this.dispatchEvent(new CustomEvent("print-add", { detail: item }))
        }
      />,
    );
  }
  disconnectedCallback() {
    this.root?.unmount();
  }
}
if (!customElements.get("print-designer"))
  customElements.define("print-designer", PrintDesigner);
