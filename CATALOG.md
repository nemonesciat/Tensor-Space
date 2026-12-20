# Run Tensor Space and share a catalog

## Windows desktop

On x64 Windows with the .NET Framework compiler, Microsoft Edge WebView2 Runtime, PowerShell 7 and Node 24, run `./desktop/Build.ps1` from the repository root. It packages the existing standalone HTML. After source edits run `npm run verify` first. The initial build downloads a pinned Microsoft WebView2 SDK from NuGet and checks its SHA-256 digest.

If an older build is running, use `./desktop/Build.ps1 -VersionFolder 0.17` to create a separate **desktop/out/0.17** directory.

Keep the entire **desktop/out** directory together. Launch **Tensor Space.exe**. Its embedded workbench uses WebView2 with a separate profile under LocalAppData/TensorSpace/Profile. No browser tab or local server is required. Browser-local collections can be transferred using **My functions → Export library**. External links are disabled in the desktop window. This development build is unsigned.

## Share a collection

1. For the complete collection use **atlas.catalog.json**. For the smaller starter set choose **Workbench → Open** and select **Starter.catalog.json** from the Windows output directory. Search for Jacobi. The proof and the reusable bracket definitions are separate entries.
2. Open the proof. Rewind the timeline and compare both cancellation orders. Choose **Save proof** to preserve branches. **Save project** preserves the schematic only.
3. To make a catalog, use **Open** and multi-select two or more saved projects, proofs or exported function libraries. Use distinct filenames. Select **Save catalog** to download one JSON file. The limit is 128 records totaling 5 MB.
4. Share the file with another reader. Opening it recomputes the summaries and checks every proof branch. Inspect source, comments and project content before sharing. Each record includes its original contents.

To use the bracket library, start with **Shear and rotate**, open the starter catalog and choose the definitions entry. The new functions appear in **Add**. A project that already defines Commutator will reject the duplicate. Definitions can call each other. A proof records a claim about its own schematic. In Workshops → Lemmas, a checked unconditional lemma can be used later in the same notebook. Standalone cancellation histories remain separate.

## Command line

Use Node 24 in a repository checkout. These commands need no desktop runtime or browser. In PowerShell 7 run

```powershell
node tensor.mjs run examples/indexed.schematic.json 0.75
node tensor.mjs check examples/jacobi.proof.json
node tensor.mjs use examples/compose.txt examples/brackets.library.json > composed.json
node tensor.mjs run composed.json
node tensor.mjs pack examples/jacobi.proof.json examples/indexed.schematic.json examples/brackets.library.json > collection.json
node tensor.mjs list collection.json Jacobi
node tensor.mjs get collection.json jacobi.proof.json > restored.json
node tensor.mjs check restored.json
```

Check reports the end of every recorded branch regardless of the saved playhead. Exit 0 means at least one branch establishes equality and every recorded step is valid. Exit 2 means valid steps but no completed proof. Invalid input returns 1. The symbolic rules are described in [Workbench](WORKBENCH.md).

## Toward a public theorem library

The [public catalog](public/README.md) is distributed through GitHub. Three areas remain for a hosted service.

1. **Typed statements.** Give each lemma named parameters, domains, hypotheses and a conclusion. Separate a reusable statement from any example values. Link an ATG proposition to a stable statement ID and edition.
2. **Checked composition.** Store the exact version of every dependency, the substitution used at each application and evidence for its hypotheses. Reject cycles and replay the dependencies before accepting a conclusion. A numerical example cannot discharge a universal hypothesis. Keep symbolic and Lean checks separately labeled.
3. **Publication and discovery.** Preview the complete dependency set, attribution, license and source before an explicit publish action. Retain old versions for replay. Search by type, operation and conclusion. Begin with a small reviewed collection of ATG examples.

A first target is to reuse the commutator product rule twice to derive the rule for a product of three maps. A reader should be able to expand either application and see exactly how its variables were instantiated.
