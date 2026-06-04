# bezier-editor

[![Demo](https://img.shields.io/badge/demo-sen.ltd%2Fportfolio%2Fbezier--editor-7cc4ff)](https://sen.ltd/portfolio/bezier-editor/)

Visual cubic-bezier easing editor with draggable control points and a live animation preview. Drag the handles, watch the curve update, see the timing function CSS, run a preview.

**Live demo**: https://sen.ltd/portfolio/bezier-editor/

![Screenshot](./assets/screenshot.png)

## 特徴

- **Draggable handles** — pink (P1) and green (P2) move freely; x's stay clamped to [0, 1], y's are unbounded so back-out / spring overshoot works
- **Live SVG curve** with grid lines for `y=0` and `y=1` so overshoot is visible
- **Animated preview box** running the current easing — bounces left↔right alternating with the duration slider
- **CSS output** — bare `cubic-bezier(…)` and the matching CSS keyword if it equals `ease`, `ease-in`, `ease-out`, `ease-in-out`, or `linear`
- **12 presets** including ease-in-back, ease-out-back, ease-in-out-back, spring
- **18 unit tests** for the parametric bezier, the binary-search inverse, the (x→y) easing function, presets, and the named-keyword matcher
- Zero dependencies, no build step

## ローカル起動

```sh
npm run serve
# → http://localhost:8080
```

## テスト

```sh
npm test
```

## アーキテクチャ

```
bezier.js   ← Pure math: bezierX, bezierY, solveT, easeAt, samples, normalize, toCSS, matchNamed (18 tests)
presets.js  ← 12 named easing quads
app.js      ← SVG rendering + pointer events + animation glue
```

`bezier.js` は DOM 非依存。Node テストで関数全部を完全に検証してから、UI 層は SVG 描画とイベント処理だけを担当する。

## ライセンス

MIT. See [LICENSE](./LICENSE).

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/bezier-editor/
- 📝 記事: https://qiita.com/sen-ltd/items/f5f7a17b2550901a5430
- 📝 dev.to: https://dev.to/sendotltd/building-a-visual-cubic-bezier-editor-in-500-lines-why-browsers-binary-search-the-inverse-1ci0
<!-- /sen-publish:links -->
