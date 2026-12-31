import { expect, test } from "vitest";
import { stationUrl, webApp } from "./station";

test("an address on the home network gets http, Festi's port and the app path", () => {
  expect(stationUrl("192.168.1.20")).toBe("http://192.168.1.20:8765/app/");
  expect(stationUrl("beast-pc.local")).toBe("http://beast-pc.local:8765/app/");
  expect(stationUrl("localhost")).toBe("http://localhost:8765/app/");
  expect(stationUrl("my-nas")).toBe("http://my-nas:8765/app/");
});
test("a real web address gets https and no port", () => {
  expect(stationUrl("music.example.com")).toBe("https://music.example.com/app/");
  expect(stationUrl("beast.tail1234.ts.net/")).toBe("https://beast.tail1234.ts.net/app/");
});
test("what someone typed or pasted in full is kept", () => {
  expect(stationUrl("http://192.168.1.20:9000")).toBe("http://192.168.1.20:9000/app/");
  expect(stationUrl(" https://music.example.com/app/library?x=1 ")).toBe("https://music.example.com/app/");
  expect(stationUrl("100.101.102.103:8765")).toBe("http://100.101.102.103:8765/app/");
});
test("a pairing link still pairs", () => {
  expect(stationUrl("http://192.168.1.20:8765/pair?code=ABC123")).toBe("http://192.168.1.20:8765/pair?code=ABC123");
});
test("nonsense and other kinds of link are refused", () => {
  for (const bad of ["", "   ", "not an address", "javascript:alert(1)", "ftp://x.com", "http://", "http://user:pw@example.com"]) expect(stationUrl(bad), bad).toBeNull();
});

const nowhere = { served: null, saved: null, hosted: null, phone: false };
test("a computer that has never been here opens the Festi running on it", () => {
  expect(webApp(nowhere)).toEqual({ href: "http://127.0.0.1:8765/app/", where: "this computer" });
});
test("a phone has no Festi of its own, so it is asked for an address", () => {
  expect(webApp({ ...nowhere, phone: true })).toBeNull();
});
test("the station this page came from wins, then the one you opened before, then the public one", () => {
  const all = { served: "http://192.168.1.20:8765", saved: "https://beast.tail1234.ts.net/app/", hosted: "https://festi.example.com/app/", phone: true };
  expect(webApp(all)).toEqual({ href: "http://192.168.1.20:8765/app/", where: "192.168.1.20:8765" });
  expect(webApp({ ...all, served: null })).toEqual({ href: "https://beast.tail1234.ts.net/app/", where: "beast.tail1234.ts.net" });
  expect(webApp({ ...all, served: null, saved: null })).toEqual({ href: "https://festi.example.com/app/", where: "festi.example.com" });
});
test("a saved address that isn't one is skipped", () => {
  expect(webApp({ ...nowhere, saved: "javascript:alert(1)" })?.where).toBe("this computer");
});
