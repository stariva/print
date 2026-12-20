import { createRoot } from "react-dom/client";
import { fonts, weights } from "./config/pricingConfig";
import { files } from "./fonts";
import { App } from "./main";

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
  private customization?: { cat: number; text: string };
  private customize = (event: Event) => {
    const id = (event as CustomEvent<unknown>).detail;
    if (id === 0) this.customization = { cat: 0, text: "Handmade" };
    else if (id === 2) this.customization = { cat: 1, text: "Мята" };
    else return;
    this.render();
  };
  connectedCallback() {
    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/print-widget/widget.css";
    const host = document.createElement("div");
    host.className = "embedded";
    shadow.replaceChildren(css, host);
    this.root = createRoot(host);
    window.addEventListener("customize", this.customize);
    this.render();
  }
  private render() {
    this.root?.render(
      <App
        customization={this.customization}
        onAdd={(item) =>
          this.dispatchEvent(new CustomEvent("print-add", { detail: item }))
        }
      />,
    );
  }
  disconnectedCallback() {
    window.removeEventListener("customize", this.customize);
    this.root?.unmount();
  }
}
if (!customElements.get("print-designer"))
  customElements.define("print-designer", PrintDesigner);
