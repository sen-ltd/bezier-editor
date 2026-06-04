import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  bezierX, bezierY, solveT, easeAt, samples, normalize, toCSS, matchNamed, NAMED,
} from "../bezier.js";

describe("parametric bezier", () => {
  test("t=0 → (0, 0)", () => {
    assert.equal(bezierX(0, 0.25, 0.75), 0);
    assert.equal(bezierY(0, 0.5, 0.5), 0);
  });
  test("t=1 → (1, 1)", () => {
    assert.equal(bezierX(1, 0.25, 0.75), 1);
    assert.equal(bezierY(1, 0.5, 0.5), 1);
  });
  test("linear (0,0,1,1): x and y agree at every t", () => {
    // The curve isn't t = x in parametric form (it's smoothstep), but
    // because bezierX === bezierY when (x1,y1)=(0,0) and (x2,y2)=(1,1),
    // y as a function of x is the identity. Test the parametric agreement
    // here; easeAt covers the (x → y) identity below.
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      assert.ok(Math.abs(bezierX(t, 0, 1) - bezierY(t, 0, 1)) < 1e-9);
    }
  });
});

describe("solveT — binary-search inverse", () => {
  test("solveT(x) inverts bezierX: bezierX(solveT(x), …) ≈ x", () => {
    // Don't expect solveT to return x — it returns the parameter t such
    // that bezierX(t) ≈ x. For non-degenerate cases solveT(x) ≠ x.
    for (const x of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const t = solveT(x, 0, 1);
      assert.ok(Math.abs(bezierX(t, 0, 1) - x) < 1e-4);
    }
  });

  test("x clamped to [0, 1]", () => {
    assert.equal(solveT(-0.5, 0.25, 0.75), 0);
    assert.equal(solveT(1.5, 0.25, 0.75), 1);
  });

  test("solveT yields t such that bezierX(t) ≈ x", () => {
    const x1 = 0.25, x2 = 0.75;
    for (const target of [0.2, 0.5, 0.8]) {
      const t = solveT(target, x1, x2);
      const x = bezierX(t, x1, x2);
      assert.ok(Math.abs(x - target) < 1e-4, `t=${t}, x=${x}, target=${target}`);
    }
  });
});

describe("easeAt — the headline function", () => {
  test("linear is identity", () => {
    for (const x of [0, 0.25, 0.5, 0.75, 1]) {
      assert.ok(Math.abs(easeAt(x, 0, 0, 1, 1) - x) < 1e-4);
    }
  });

  test("ease-out is monotonic and ends at 1", () => {
    const xs = [0, 0.1, 0.2, 0.4, 0.6, 0.8, 1];
    let prev = -Infinity;
    for (const x of xs) {
      const y = easeAt(x, 0, 0, 0.58, 1);
      assert.ok(y >= prev, `not monotonic at x=${x}`);
      prev = y;
    }
    assert.ok(Math.abs(easeAt(1, 0, 0, 0.58, 1) - 1) < 1e-4);
  });

  test("back-out overshoots past 1", () => {
    // The "back-out" cubic-bezier from the CSS-animation-designer article
    const max = Math.max(
      easeAt(0.5, 0.34, 1.56, 0.64, 1),
      easeAt(0.65, 0.34, 1.56, 0.64, 1),
      easeAt(0.7, 0.34, 1.56, 0.64, 1),
    );
    assert.ok(max > 1, `expected overshoot >1, got max=${max}`);
  });
});

describe("samples", () => {
  test("default 80 samples + endpoints", () => {
    const pts = samples(0.25, 0.5, 0.75, 0.5);
    assert.equal(pts.length, 81);
    assert.deepEqual(pts[0], { x: 0, y: 0 });
    // closing point ≈ (1, 1)
    assert.ok(Math.abs(pts[80].x - 1) < 1e-9);
    assert.ok(Math.abs(pts[80].y - 1) < 1e-9);
  });

  test("custom sample count", () => {
    assert.equal(samples(0, 0, 1, 1, 10).length, 11);
  });
});

describe("normalize", () => {
  test("x's get clamped to [0, 1]", () => {
    const [x1, _y1, x2, _y2] = normalize(-0.5, 1.2, 1.7, -0.3);
    assert.equal(x1, 0);
    assert.equal(x2, 1);
  });
  test("y's are unbounded (overshoot allowed)", () => {
    const [_x1, y1, _x2, y2] = normalize(0.5, 1.6, 0.5, -0.4);
    assert.equal(y1, 1.6);
    assert.equal(y2, -0.4);
  });
});

describe("toCSS", () => {
  test("default 3-decimal precision", () => {
    assert.equal(toCSS(0.4233, 0, 0.58, 1), "cubic-bezier(0.423, 0, 0.58, 1)");
  });
  test("trailing zeros trimmed", () => {
    assert.equal(toCSS(0.5, 0.5, 0.5, 0.5), "cubic-bezier(0.5, 0.5, 0.5, 0.5)");
  });
});

describe("matchNamed", () => {
  test("exact CSS keywords recognised", () => {
    for (const [name, quad] of Object.entries(NAMED)) {
      assert.equal(matchNamed(...quad), name, `failed to match ${name}`);
    }
  });

  test("near match within tolerance", () => {
    assert.equal(matchNamed(0.255, 0.105, 0.245, 0.995), "ease");
  });

  test("no match returns null", () => {
    assert.equal(matchNamed(0.5, 1.5, 0.5, 0.5), null);
  });
});
