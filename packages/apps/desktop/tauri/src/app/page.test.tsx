import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import RootLayout, { metadata } from "./layout";
import Page from "./page";

describe("application routes", () => {
  it("renders the workspace loading shell", () => {
    const html = renderToStaticMarkup(<Page />);
    expect(html).toContain("Loading your workspace");
    expect(html).toContain("oc");
  });

  it("renders the root layout and exposes metadata", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <main>child route</main>
      </RootLayout>,
    );
    expect(html).toContain("<html");
    expect(html).toContain("openchat-light");
    expect(html).toContain("child route");
    expect(metadata.title).toBe("OpenChat");
    expect(metadata.description).toContain("self-hosted");
  });
});
