import { describe, expect, it } from "vitest";
import { SAREES } from "@/lib/catalog";
import { deliveryEstimate } from "@/lib/delivery";
import { apply, facetCounts, parseFilters, toQuery } from "@/lib/filters";

describe("filters", () => {
  it("ORs within a facet and ANDs across facets", () => {
    const f = parseFilters(new URLSearchParams("weave=kanjivaram,banarasi&colour=Red"));
    expect(apply(SAREES, f).map((s) => s.slug)).toEqual(["kanjivaram-vermilion-temple"]);
  });
  it("drops values it doesn't recognise", () => {
    const f = parseFilters(new URLSearchParams("weave=polyester&fabric=Nylon&max=999&sort=random"));
    expect(toQuery(f)).toBe("");
  });
  it("round-trips through the URL", () => {
    const q = "weave=jamdani&fabric=Cotton&occasion=Festive&max=20000&sort=price-asc";
    expect(toQuery(parseFilters(new URLSearchParams(q)))).toBe(q);
  });
  it("counts what each option would give, so dead ends can be disabled", () => {
    const c = facetCounts(SAREES, parseFilters(new URLSearchParams("fabric=Cotton")));
    expect(c.weave.kanjivaram).toBe(0);
    expect(c.weave.jamdani).toBe(2);
  });
  it("sorts by price", () => {
    const r = apply(SAREES, parseFilters(new URLSearchParams("sort=price-asc")));
    expect(r[0]!.pricePaise).toBeLessThanOrEqual(r[1]!.pricePaise);
  });
});

describe("delivery estimates", () => {
  it("is quickest near Hyderabad and slowest to the east", () => {
    expect(deliveryEstimate("500001")).toEqual({ minDays: 2, maxDays: 3 });
    expect(deliveryEstimate("781001")!.maxDays).toBeGreaterThan(deliveryEstimate("110001")!.maxDays);
    expect(deliveryEstimate("012345")).toBeNull();
  });
});
