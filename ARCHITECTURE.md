# Tensor Space contributor map

The public entry points are the standalone HTML, tensor.mjs for Node, and desktop/Build.ps1 for Windows. Run commands from the repository root. Node 24 runs the TypeScript sources directly with type stripping. The HTML bundles all browser dependencies using build.mjs. site.mjs stages the public files.

| Location | Responsibility |
| --- | --- |
| main.ts | Browser composition, editor events and lesson routing |
| src/algebra | Matrix, residue and expression primitives |
| src/geometry | Projection, curvature, transport and field calculations |
| src/schematic | Language, evaluation, indexed sheets and measurements |
| src/motion | Keyframes, sampled property changes, numerical invariants and parameter experiments |
| src/publication | Shared vector diagrams, 3D projections and keyframe sequences |
| src/proofs | Symbolic checks, arithmetic witnesses and proof replay |
| src/library | Catalog data, lesson metadata and reusable examples |
| src/views | Existing editors, DOM bindings, HTML and CSS fragments |
| src/workshops | One view per workshop, common controls in ui.ts, registrations in workshops.ts |
| tests | Offline regression tests and portable file checks |
| tools | Development checks and release utilities |
| examples | Public, hand-inspectable projects and proof records |

## Add a workshop

1. Put the mathematical operation in the appropriate computational module. Keep browser state in views or workshops. Keep a type-only dependency explicit with import type.
2. Add a focused test. Cover a known result, an invalid input and any relevant round trip. New test files must be included in the npm test command.
3. Write one view that accepts a container and Session. Use textContent for user input. Register the view once in src/workshops/workshops.ts. Persist work through the project or a versioned data format.
4. For an editable schematic specimen add an atlas entry with a unique ID. The lesson list and workbench consume the same source.
5. Run npm run verify. It checks runtime import cycles across src, screens computational modules for UI imports and common browser globals, type-checks the app, rebuilds the offline file and runs tests. Run npm run site to stage the public site. Include the rebuilt HTML with source changes.

The import check uses the esbuild runtime graph. Type-only references are erased. Global detection is a guardrail and does not sandbox code. Existing large editors in main.ts and bench-ui.ts can be split by responsibility as they evolve. Avoid adding domain logic there.

The current public catalog is generated with npm run catalog. See [formal checks](formal/README.md) before changing the notebook language. Regenerate both the Lean records and the catalog when the bundled scripts change. The verification command detects stale generated files.

## Proof maps

src/views/bounds-ui.ts presents the independent TensorScript partial order fragment. External statements remain hypotheses. Each edit clears stale conclusions. Domain labels and citations never enter executable Lean syntax.

## TensorScript integration

The independent [TensorScript repository](https://github.com/nemonesciat/TensorScript) owns the parser, evaluator, numerical bridge and Lean emitter. The editor lives in src/views/tsr-ui.ts. The library panel in src/views/tsr-library.ts reads the pinned catalog, inserts checked imports into drafts and keeps one in-memory draft while trying examples. The call navigator in src/views/tsr-calls.ts follows scoped paths and uses the compiler’s source locations. Its component inspector in src/views/tsr-components.ts converts row-major offsets into one-based labels. Only the numerical bridge pads small spaces to three coordinates. Update with `node tools/tensorscript.mjs --update ../TensorScript` from a clean, reviewed upstream revision, then run `npm run verify`. The upstream manifest pins the commit and normalized file hashes. The default build needs no second checkout. Preserve .tsr source or JSON alongside the numerical projection to retain assertions.
