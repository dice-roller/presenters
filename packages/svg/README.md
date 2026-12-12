<p align="center">
    <img src="https://assets.dice-roller.dev/logos/logo.svg" alt="RPG Dice Roller" width="200"/>
</p>

# SVG presenter

CSS-stylable SVG output for [RPG Dice Roller](https://github.com/dice-roller/rpg-dice-roller) v6.

```sh
npm install @dice-roller/svg-presenter @dice-roller/rpg-dice-roller@next
```

Run the local playground from the repository root with `npm run dev`, then open `/svg/`.

## SVG presenter

```typescript
import { Roll } from "@dice-roller/rpg-dice-roller";
import { SvgPresenter } from "@dice-roller/svg-presenter";

// Standard dice artwork is included automatically.
const presenter = new SvgPresenter();
const svg = new Roll("2d6 + 3").present(presenter);
```

The presenter supports rolls, histories and expression results. It uses the core
library's types and reads existing results without evaluating or rolling again.
The SVG renderer and text-slot helper live in `packages/svg/src/`. The artwork
gallery lives in `demo/svg/`. Demo result examples are real `Roll` instances
created by `demo/svg/roll-examples.ts`, using an independent seeded engine per
notation. Appearance changes reuse those rolls without evaluating again.

`tests/integration.test.ts` runs every supported example through the installed
core, then checks rendered dice values, flags, exclusions, quantities, counts and
totals against the actual result tree. An exhaustive walk of the installed core's
result union makes new/renamed result types a TypeScript error until integration
coverage is updated. The suite also checks real histories, repeatable
seeds, export/import and absence of extra random draws during presentation.

Handwritten fixtures under `tests/fixtures/` are isolated layout/escaping tests;
they are not used by the demo or presented as integration coverage.

The dice roller is a peer dependency requiring v6 (including prereleases), and a
development dependency using the published v6 beta. Vue and Vite are only used
by the local demo and are not package dependencies.

The presenter bundles the default dice artwork as SVG strings. It works in Node
and browsers without filesystem access, fetch requests or SVG import loaders.

Pass appearance settings in a single options object. To customise artwork, add
only the shapes you want to override under `artwork`. Other shapes, including the
generic fallback, retain their bundled defaults. `SvgPresenterOptions` is exported
for reusable option objects.

```typescript
const presenter = new SvgPresenter({ size: 100 });

// customD20Svg is your trusted SVG template string.
const customised = new SvgPresenter({
  size: 100,
  artwork: { d20: customD20Svg },
});
```

Artwork keys are `d2`, `d4`, `d6`, `d8`, `d10`, `d12`, `d20` and `generic`.
Percentile dice use `d10`, and Fudge dice use `d6`. Add a key such as `d13` to
provide dedicated artwork for another face count, or override `generic` to
change the fallback. Custom templates must include an empty
`<text data-slot="value">` element as described in the [artwork guide](assets/dice/README.md).

The frozen `defaultArtwork` map is also exported for galleries and direct
`renderSvg` calls. Raw SVG assets remain available through exports such as
`@dice-roller/svg-presenter/icons/d20.svg`; Vite users can append `?raw` when
importing a custom template string.

Pool and group descriptions are displayed once alongside their results. Inline
descriptions follow the pool or group; block descriptions sit above it and wrap
as needed. Set `showDescriptions: false` to hide them. The local demo includes
nested examples and a matching appearance control.

## Width and wrapping

`width` sets the SVG drawing width, including 24 units of padding on each side.
It defaults to `1040`. Results and notation wrap to fit that width. The value
must be finite and greater than `48`.

```typescript
const presenter = new SvgPresenter({ width: 800 });
```

Use `noWrap: true` to keep each roll expression on a single line. The SVG then
sizes itself to its contents; `width` does not constrain it. Histories still
place each roll separately, and labels, descriptions and modifier flags retain
their own layout around the dice.

```typescript
const presenter = new SvgPresenter({ noWrap: true });
```

These are SVG drawing units, not the containing element's pixel width. CSS can
scale the output, but does not recalculate wrapping. A wide, unwrapped SVG can
be placed inside a horizontally scrolling container to retain readable dice.

## Comparisons and conditional rolls

Expression comparisons display their evaluated operands using `=`, `≠`, `<`, `>`,
`≤` or `≥`, followed by a small `true · 1` or `false · 0` outcome underneath.
The outcome remains numeric, including when a comparison is used in arithmetic.
`!=` and `<>` both display as `≠`; `data-operator` retains the original operator.

Ternaries use an **IF → THEN/ELSE** flow. The IF card shows the evaluated check
and its zero/non-zero truth value; the other card shows only the selected branch.
Cards stack vertically when the configured width is too narrow. `noWrap: true`
keeps the flow horizontal. Hover a card for its role and value; the complete
conditional's tooltip also explains which branch was not evaluated.

`$$condition` displays its stored numeric value in a dashed outline with a small
`$$condition` label. It never renders the check's dice again. This also supports
shorthand ternaries, nested bindings and dropped group members. Decision labels
remain visible independently of dice labels and modifier labels.

Wrappers expose `comparison-result` (`data-operator`, `data-truth`, `data-value`),
`conditional-result` (`data-condition-value`, `data-selected-branch`, `data-value`,
`data-layout`), and `condition-reference-result` (`data-value`). Cards use
`conditional-part-result` with `data-part="condition"` or `selected-branch`.
They participate in the same most-specific hover highlighting as pools and groups.

Comparisons, ternaries and references require dice roller `6.0.0-beta.6` or
later. The demo and integration tests evaluate these examples through the core.
Caller data references such as `$character.bonus` use the same value marker
with their own notation.

```typescript
new Roll("((d20)>=10) ? (2d8+$$condition) : (d4)").present(new SvgPresenter());
```

## Caller data variables

Pass your variables in the dice roller's `data` option. Single-dollar references
such as `$strength` and `$attr.resistance.fire` show their resolved numeric value
in a dashed outline, with the original path below it. Set
`showVariableLabels: false` to hide the path beneath the value. This also hides
the label beneath `$$condition` values. Hovering still shows the name and value.

```typescript
const roll = new Roll("2d6 + $strength + $attr.resistance.fire", {
  data: { strength: 3, attr: { resistance: { fire: -1.25 } } },
});
const svg = roll.present(new SvgPresenter());
```

## Selecting dice

Each rendered die has `data-*` attributes on its enclosing `<g>`, covering its
SVG, caption and modifier markers. The die type is the core factory name
(`standard`, `percentile`, `fudge`, `range`, `face`, or a registered custom name).
The shape describes the artwork actually used, independently of the die type.
Face counts come directly from the core snapshot: for example, default `dF`
currently has three equally likely faces and uses the d6 artwork.

| Attribute                          | Value                                                           |
| ---------------------------------- | --------------------------------------------------------------- |
| `data-die-type`                    | Core die factory name                                           |
| `data-faces`                       | Face count, including repeated faces                            |
| `data-notation`                    | Die notation, such as `d20`, `d%`, or `dF`                      |
| `data-shape`                       | Artwork key, such as `d20`, `d6`, or `generic`                  |
| `data-min`, `data-max`             | Lowest and highest possible values                              |
| `data-value`, `data-initial-value` | Final and original rolled values                                |
| `data-calculation-value`           | Value used for scoring before exclusion                         |
| `data-use-in-total`                | The die's own inclusion state (`true` / `false`)                |
| `data-excluded`                    | Effective exclusion, including a dropped enclosing group member |
| `data-flags`                       | Space-separated modifier flags; empty if there are none         |

```css
[data-die-type="standard"][data-faces="20"] .die-outline {
  stroke: rebeccapurple;
}

[data-flags~="explode"] .die-value {
  font-weight: 800;
}

[data-excluded="true"] {
  opacity: 0.3;
}
```

```javascript
const dice = document.querySelectorAll('[data-die-type="fudge"]');
for (const die of dice) {
  console.log(Number(die.dataset.value), Number(die.dataset.faces));
}
```

Selectors work when the SVG is inserted inline in the document. Values remain
in the metadata when `showValues` is false; that option only hides visible text.

### Matching sets

When a roll records matching sets, the presenter shows **Set A**, **Set B**,
and so on below the items in each set. Letters are assigned within the owning
pool or group in modifier and set order. The tooltip lists every matching set
alongside the item's usual score and flags.

Both dice and group members expose the same identities through
`data-matching-sets`. This attribute contains space-separated, zero-based
`modifierIndex:setIndex` pairs. Scope selectors to the owning pool or group
because different owners can reuse the same indexes. For example,
`[data-matching-sets~="0:1"]` selects members of the second set from the first
modifier within a given owner.

`showModifierLabels: false` hides the visible set labels. Tooltips and the
attribute remain available. Matching targets require RPG Dice Roller
6.0.0-beta.14 or later. Matching critical successes and failures require
6.0.0-beta.15 or later. Matching-set explosions require 6.0.0-beta.17 or
later. For example, `6d6!>=4#>=4` labels each set that triggers an explosion,
including sets formed by newly rolled dice. With `2d6!!p#2`, a compounded
die can show several set labels if its descendants triggered further explosions.

Matching-set re-rolls require RPG Dice Roller 6.0.0-beta.18 or later. Each
replacement inherits its parent's set labels. With `6d6r2>=1#`, a die can
belong to both its original set and a later set formed by the replacements.
With `4d6ro:2#2`, a pair of ones produces four dice that all highlight together.

In inline SVG, hovering or focusing a matching die or group member draws a
dashed outline around every member of each set that contains the active item.
For example, if a die belongs to Set A and Set B, both sets highlight.
Set `--matching-set-highlight-color` to customise the dashed outline colour.
For touch layouts, a host page can toggle `data-matching-active` on the tapped
item, as the SVG demo does. The presenter emits the highlighting styles with
the SVG.

## Selecting dice pools

Every pool has a `g.dice-pool-result` wrapper with `data-pool="true"`.
It contains the pool's parentheses, dice and descriptions. A transparent hit area
lets blank spaces show the pool tooltip; dice and modifier icons keep their own
more specific tooltips. Pools inside a group member retain both nested wrappers.

| Attribute            | Meaning                                                            |
| -------------------- | ------------------------------------------------------------------ |
| `data-notation`      | Canonical pool notation, including modifiers, without descriptions |
| `data-quantity`      | Initial evaluated dice quantity                                    |
| `data-result-count`  | Number of resulting dice, including generated and dropped results  |
| `data-counted-count` | Results whose own `useInTotal` flag is true                        |
| `data-value`         | Pool value after its own modifiers                                 |

For example, a pool tooltip can show
`Dice pool: 3d8kh1; 3 results; 1 counted; total 8`.
Counts refer to the resulting snapshot, rather than discarded reroll attempts.
A pool in a dropped group member retains its own value and counted results; its
tooltip additionally notes exclusion by the enclosing group. The group member's
tooltip reports its effective contribution. Metadata and hover areas remain
available when visible labels, values, notation or totals are hidden.

```javascript
const pools = document.querySelectorAll('g[data-pool="true"]');
```

## Hover highlights

Inline SVG highlights the most specific pool, group member or roll group under
pointer hover with a faint fill and rounded outline. Hover a pool's dice or blank
space for the pool highlight; hover an operator between pools for the member;
hover group braces, commas or its description for the whole group. Ancestor
highlights are suppressed while a nested region is hovered, including nested
roll groups. Dice and modifier icons retain their own tooltips.

Whole groups use `g.roll-group-result[data-group="true"]`, with `data-notation`,
`data-member-count`, `data-counted-count` and `data-value`. These wrappers remain
available when descriptions, labels, icons or totals are hidden.

```css
.result-preview {
  --result-hover-color: currentColor;
  --result-hover-fill-opacity: 0.05;
  --result-hover-stroke-opacity: 0.45;
}

/* Hide visual highlights while retaining hover areas and tooltips. */
.result-preview.no-highlights {
  --result-hover-fill-opacity: 0;
  --result-hover-stroke-opacity: 0;
}
```

Highlight outlines do not intercept pointer events or reserve layout space.
The SVG includes the CSS, using `:hover` and `:has()` in supporting browsers;
external page styles can customise an SVG embedded inline. An SVG used through
`<img>` does not expose these interactive regions to the containing page.

## Matching mathematical parentheses

Hover a function name or either of its parentheses to brighten the name and both
parentheses together. Hover either
mathematical grouping parenthesis to brighten its matching partner. Arguments
and nested pairs do not trigger the outer pair. Dice-pool parentheses retain
only their existing pool highlight.

This includes parentheses inserted by the presenter to preserve precedence.
No font-size or weight changes are used, so the highlight does not shift text.
Function and grouping scopes use `g.math-group-result` with `data-math-group`
set to `function` or `parentheses`. Functions also expose `data-function`.
These effects use CSS `:has()` and require an interactive SVG.

```css
.result-preview {
  --math-hover-color: #bda0ff;
}
```

## Optional labels and totals

These appearance options default to `true`. Set any to `false` to hide that
part of the output; hidden labels do not reserve their usual layout space.

| Option               | Controls                                                    |
| -------------------- | ----------------------------------------------------------- |
| `showDiceLabels`     | Die notation below each icon                                |
| `showVariableLabels` | Names below variable and system reference values            |
| `showModifierLabels` | Modifier labels below dice, group members, pools and groups |
| `showNotation`       | The supplied notation above each roll                       |
| `showTotals`         | Individual roll totals and the history total                |

```typescript
const presenter = new SvgPresenter({
  showDiceLabels: false,
  showModifierLabels: false,
  showNotation: false,
  showTotals: false,
});
```

Tooltips, `data-*` attributes, exclusion styling and calculated results remain
available independently of these visibility options.

## Modifier icons

The presenter displays open line symbols for explosions, compound and penetrating
explosions, rerolls, unique, min/max, target successes/failures, and critical
successes/failures. Critical success uses a star; critical failure uses a skull.
Compound explosions show overlapping purple and amber bursts. Combined compound
and penetrate outcomes show two separate symbols. Dropped results remain faded
and crossed out. Keep and sort do not need additional icons.

```typescript
const presenter = new SvgPresenter({
  showModifierIcons: true,
  modifierIconPosition: "below", // "corner" (default) or "below"
});
```

`showModifierIcons` is independent of `showModifierLabels`. Once and limited
variants share their family's symbol; labels and tooltips retain their details.
Matching batch explosions (`!m`) use a burst with two matching pips. The
slashed burst marks a failed batch (`!mf`), where the modifier resets the pool's
score to zero. Each badge appears on the dice flagged by the core.

Icons represent actual result flags, rather than every modifier in the notation.
Map is an exception: its icon is derived from the evaluated `mapResult`, not a core flag.
A uniqueness icon means a duplicate was rerolled, not that uniqueness is guaranteed.
Group modifier labels are smaller captions centred beneath the whole member and wrap
within its width. Group member flags are displayed on that member, without repeating them on every
nested die. Icons wrap into additional rows when needed.

Calculated keep and drop quantities appear as captions centred beneath the pool
or group they apply to. For example, `5d6kh($keep + 1)` with `$keep` set to 2 shows
**Keep highest 3**. Hover the caption or the enclosing pool or group to see
`kh($keep+1) → 3`. These values come from the evaluated result, including when
the quantity expression rolls its own dice. The pool or group tooltip still
shows the calculation if `showModifierLabels` is false.

Each `.calculated-selection-label` has `data-modifier-index` (its index in the
owning node's modifier array), `data-notation` and `data-quantity`. The evaluated
quantity can exceed the number of items available. The existing counted and
dropped markers show the actual outcome.

Corner placement cuts transparent circular gaps out of the artwork behind each
symbol. It does not paint a background colour. Below placement generates no
artwork cutouts; the compound symbol still masks its rear burst internally.
Every render generates unique mask identifiers, so multiple outputs can share a
page safely. Keep the generated definitions with their SVG.

Each icon has `data-modifier` and a matching `modifier-*` class. Values are:
`explode`, `explode-matching-batch`, `explode-matching-batch-failure`,
`compound`, `penetrate`, `re-roll`, `unique`, `min`, `max`, `map`,
`target-success`, `target-failure`, `critical-success`, and `critical-failure`.
Icons remain meaningful in monochrome. Colours can be overridden with CSS:

```css
.result-preview {
  --modifier-explode-color: #9b5d0a;
  --modifier-critical-success-color: #96700b;
}

/* One colour for all symbols, including compound's rear burst. */
.result-preview.monochrome {
  --modifier-icon-color: currentColor;
}
```

Every icon family supports `--modifier-{data-modifier}-color`. Compound's rear
burst follows `--modifier-explode-color`. The demo includes placement, visibility
and monochrome controls, plus seeded real examples of the modifier families supported by the installed core.

## Mapped results

Map uses a diagonal DNA double-helix icon on each mapped die or immediate group
member.
The maps-to arrow remains in the displayed mapping expression.
Set `--modifier-map-color` to customise the icon colour.
By default dice show their mapped value, and group members show their expression
followed by the mapped total. Set `expandInlineRolls: true` to show the evaluated
mapping expression, including nested dice. Expanded dice show their original
rolled face before the expression; the expression retains its actual evaluated
references, including the pre-map value. No dice are rolled during presentation.
Mapped dice and members expose `data-mapped-value`; core flags remain unchanged.

```typescript
const presenter = new SvgPresenter({ expandInlineRolls: true });
const svg = new Roll("2d6map($$value + d8)").present(presenter);
```
