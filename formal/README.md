# Reproduce the formal checks

The reference environment uses Lean 4.24.0 and its Std library. From a Node 24 checkout run npm ci and npm run lean. The command uses lean on PATH or the executable specified by LEAN_BIN. Run npm run verify to check that the recorded inputs match current sources, rebuild the app and run the tests. That second command performs a freshness check only.

The exporter converts the parsed notebook into Lean terms with prefixed identifiers. All variables inhabit one arbitrary associative ring with identity. The bracket is the commutator. An assumption becomes an explicit equality hypothesis. A use becomes a left-side rewrite with explicit arguments. The remaining goal goes to grind. The checker can reject a valid symbolic derivation if the tactic fails.

Use npm run lean -- path/to/lemmas.json for a saved notebook. Only translated notebook data is accepted. A temporary generated file in node_modules is checked. This command leaves the published report unchanged.

| File | Scope |
| --- | --- |
| Notebook1.lean | Product and Triple with two explicit applications |
| Notebook2.lean | A conditional equality under commutation |
| Notebook3.lean | Jacobi for the commutator |
| Notebook4.lean | Polarization in an associative ring |
| Arithmetic.lean | Divisibility by four, a numerical separating probe and alternating diagonal over the integers |

Each declaration prints its axiom dependencies. The report is plain data that readers can regenerate. It is not a signed attestation. Lean checks the propositions in these files. No claim is made about the whole interpreter, graphs, UI or approximate field calculations.
