import assert from "node:assert/strict";
import test from "node:test";
import { htmlToText, pageAddressProblem, readPage } from "./autoclass-reader.js";

const page = (body, { type = "text/html; charset=utf-8", status = 200, headers = {} } = {}) => new Response(body, { status, headers: { "content-type": type, ...headers } });
const LONG = "Tea is a drink made by pouring hot water over the leaves of the tea plant. ".repeat(3);

test("only public https website names can be read", () => {
  for (const ok of ["https://en.wikipedia.org/wiki/Tea", "https://example.org/a?b=1"]) assert.equal(pageAddressProblem(ok), "");
  for (const bad of ["http://news.com/a", "https://127.0.0.1/", "https://10.0.0.5/x", "https://[::1]/", "https://localhost/", "https://intranet/", "https://router.local/", "https://a.internal/x", "https://news.com:8443/", "https://user:pw@news.com/", "https://2130706433/", "ftp://news.com/", "not a url", ""]) {
    assert.notEqual(pageAddressProblem(bad), "", bad);
  }
});

test("a page with a main part is read from that part only", () => {
  const { text } = htmlToText(`<body><div>Top links Sign in</div><aside>Related</aside><main><h1>Tea</h1><p>Tea is warm.</p></main><div>Cookies</div></body>`);
  assert.equal(text, "## Tea\nTea is warm.");
});

test("a long menu of short links is dropped, a short list of words is kept", () => {
  const menu = Array.from({ length: 20 }, (_, i) => `<li>Lang ${i}</li>`).join("");
  const { text } = htmlToText(`<main><ul>${menu}</ul><p>Tea is warm and sweet.</p><ul><li>tea</li><li>milk</li><li>sugar</li></ul></main>`);
  assert.equal(text, "Tea is warm and sweet.\n- tea\n- milk\n- sugar");
});

test("a tag whose attribute holds a > does not leak into the text", () => {
  assert.equal(htmlToText(`<main><p data-mw='{"a":"x>y"}' title="a > b">Tea is warm.</p></main>`).text, "Tea is warm.");
});

test("a page becomes its words: no scripts, styles, menus; lists and headings kept", () => {
  const { title, text } = htmlToText(
    `<html><head><title>Tea &amp; Co</title><style>p{}</style></head><body><nav>Menu Home</nav><script>alert(1)</script><h1>All about tea</h1><p>Tea is &quot;warm&quot;.<br>Drink it.</p><ul><li>Green</li><li>Black</li></ul><footer>© me</footer></body></html>`
  );
  assert.equal(title, "Tea & Co");
  assert.equal(text, '## All about tea\nTea is "warm".\nDrink it.\n- Green\n- Black');
});

test("a page is read, cut to the material limit, and redirects are checked each time", async () => {
  const seen = [];
  const ok = await readPage("https://news.com/tea", { fetcher: async (url) => (seen.push(url), page(`<title>Tea</title><p>${LONG}</p>`)) });
  assert.equal(ok.ok, true);
  assert.equal(ok.title, "Tea");
  assert.match(ok.text, /^Tea is a drink/);

  const huge = await readPage("https://news.com/x", { fetcher: async () => page(`<p>${"word ".repeat(10000)}</p>`) });
  assert.equal(huge.text.length, 12000);
  assert.equal(huge.truncated, true);

  const hop = await readPage("https://news.com/old", { fetcher: async (url) => (url.endsWith("/old") ? new Response(null, { status: 301, headers: { location: "/new" } }) : page(`<p>${LONG}</p>`)) });
  assert.equal(hop.ok, true);
  assert.equal(hop.url, "https://news.com/new");

  const inward = await readPage("https://news.com/old", { fetcher: async () => new Response(null, { status: 302, headers: { location: "https://127.0.0.1/admin" } }) });
  assert.equal(inward.ok, false);
  const loop = await readPage("https://news.com/a", { fetcher: async () => new Response(null, { status: 302, headers: { location: "/a" } }) });
  assert.match(loop.message, /too many times/);
});

test("pages that are not text, are missing, fail, or are nearly empty are refused politely", async () => {
  assert.match((await readPage("https://news.com/a.pdf", { fetcher: async () => page("%PDF", { type: "application/pdf" }) })).message, /not a web page/);
  assert.match((await readPage("https://news.com/a", { fetcher: async () => page("no", { status: 404 }) })).message, /404/);
  assert.match((await readPage("https://news.com/a", { fetcher: async () => { throw new Error("down"); } })).message, /could not be reached/);
  assert.match((await readPage("https://news.com/a", { fetcher: async () => page("<p>Hi</p>") })).message, /hardly any text/);
  assert.equal((await readPage("https://news.com/a.txt", { fetcher: async () => page(LONG, { type: "text/plain" }) })).ok, true);
});
