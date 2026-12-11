import assert from "node:assert/strict";
import { test } from "node:test";
import { Roll } from "@dice-roller/rpg-dice-roller";
import { SvgPresenter } from "../dist/index.js";

test("map icons are derived from stored expressions rather than flags", () => {
  const roll = new Roll("2d6map($$value)");
  const svg = roll.present(new SvgPresenter());
  assert.equal((svg.match(/data-modifier="map"/g) ?? []).length, 2);
  assert.equal((svg.match(/data-mapped-value="/g) ?? []).length, 2);
  assert.doesNotMatch(
    roll.present(new SvgPresenter({ showModifierIcons: false })),
    /data-modifier="map"/,
  );
});

test("expanded maps render nested dice from the stored result", () => {
  const roll = new Roll("2d6map($$value + d8)");
  const compact = roll.present(new SvgPresenter());
  const expanded = roll.present(new SvgPresenter({ expandInlineRolls: true }));
  assert.equal((compact.match(/data-die-type="/g) ?? []).length, 2);
  assert.equal((expanded.match(/data-die-type="/g) ?? []).length, 4);
  assert.equal((expanded.match(/class="mapped-die-result"/g) ?? []).length, 2);
});

test("group maps show their mapped totals and expand nested dice", () => {
  const roll = new Roll("{d6,d8}map($$value + d4)kh1");
  const compact = roll.present(new SvgPresenter());
  const expanded = roll.present(new SvgPresenter({ expandInlineRolls: true }));
  assert.equal((compact.match(/data-modifier="map"/g) ?? []).length, 2);
  assert.equal((expanded.match(/data-die-type="/g) ?? []).length, 4);
  assert.match(expanded, /data-excluded="true"/);
});

test("expanded mapped dice own non-intercepting hover outlines", () => {
  const roll = new Roll("2d6map($$value + d8)");
  const compact = roll.present(new SvgPresenter());
  assert.doesNotMatch(compact, /class="mapped-die-hit-area"/);
  for (const modifierIconPosition of ["corner", "below"] as const) {
    const svg = roll.present(
      new SvgPresenter({ expandInlineRolls: true, modifierIconPosition }),
    );
    const regions = [
      ...svg.matchAll(
        /<g class="mapped-die-result"[^>]*><title>[^<]*<\/title>(<rect class="mapped-die-hit-area"[^>]*>)(<rect class="result-hover-outline"[^>]*>)/g,
      ),
    ];
    assert.equal(regions.length, 2);
    for (const region of regions) {
      assert.match(region[1]!, /pointer-events="all"/);
      assert.match(region[2]!, /pointer-events="none"/);
    }
  }
});

test("mapped members and nested maps share the most-specific hover rule", () => {
  const svg = new Roll("{d6,d8}map($$value + d4map($$value * 2))").present(
    new SvgPresenter({ expandInlineRolls: true }),
  );
  assert.equal(
    (svg.match(/class="group-member-result mapped-group-member-result"/g) ?? [])
      .length,
    2,
  );
  assert.equal((svg.match(/class="mapped-die-result"/g) ?? []).length, 2);
  assert.equal((svg.match(/class="result-hover-outline"/g) ?? []).length, 9);
  const scopes =
    ".dice-pool-result,.group-member-result,.roll-group-result,.comparison-result,.conditional-result,.conditional-part-result,.mapped-die-result";
  assert.ok(
    svg.includes(
      `:is(${scopes}):hover:not(:has(:is(${scopes}):hover))>.result-hover-outline`,
    ),
  );
  assert.doesNotMatch(svg, /:not\([^{}]*mapped-die-result:hover \*\)/);
});

test("conditional cards inside expanded maps retain their hover outlines", () => {
  const svg = new Roll("d6map(($$value >= 1) ? ($$value + d4) : (0))").present(
    new SvgPresenter({ expandInlineRolls: true }),
  );
  assert.equal((svg.match(/class="conditional-result"/g) ?? []).length, 1);
  assert.equal((svg.match(/class="conditional-part-result"/g) ?? []).length, 2);
  assert.equal((svg.match(/class="comparison-result"/g) ?? []).length, 1);
  assert.equal((svg.match(/class="result-hover-outline"/g) ?? []).length, 7);
});

test("map icon uses the DNA outline while expanded expressions retain the arrow", () => {
  const roll = new Roll("d6map($$value + 1)");
  for (const modifierIconPosition of ["corner", "below"] as const) {
    const svg = roll.present(
      new SvgPresenter({ modifierIconPosition, expandInlineRolls: true }),
    );
    assert.match(svg, /data-modifier="map" color="#7546b2"/);
    assert.match(svg, /<g transform="rotate\(45 16 16\)">/);
    assert.ok(
      svg.includes(
        "M11 0C11 8 21 8 21 16S11 24 11 32M21 0C21 8 11 8 11 16S21 24 21 32M12 3H20M12 13H20M12 19H20M12 29H20",
      ),
    );
    assert.doesNotMatch(svg, /modifier-map-transformed/);
    assert.match(svg, />↦<\/text>/);
  }
});
