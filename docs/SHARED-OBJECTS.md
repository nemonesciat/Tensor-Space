# Shared geometry · S1 and L1

[Open the two-lab workshop](https://nemonesciat.github.io/Tensor-Space/shared-093.html#geodesicAtlas) · [TensorScript contract](https://github.com/nemonesciat/TensorScript/wiki/Shared-Geometry)

## Try it

1. Choose **Link Gluing** in Geodesic Atlas. A link adopts Atlas centers and radius while preserving Gluing formulas. Both programs must use the same surface. **Tile labs** shows the two windows together. Close either one and reopen it from Objects.
2. Drag center B and watch the overlap map change. Move the radius in Gluing and watch Atlas follow. Both windows show the disk revision. Undo and Redo apply to the last edit across this pair.
3. Move the white probe in Atlas. Choose **Use Atlas probe** in Gluing to inspect the same coordinates. Compare component conventions before comparing numbers. A local tensor in chart A and a field in the common orthonormal frame have different bases.
4. Cut AC in Atlas. This changes the allowed pointwise routes. Gluing still compares all overlapping disks. Copying a point tensor to a field would require additional mathematical data.
5. **Pin** Gluing to its current revision. Change Atlas. The pinned geometry stays fixed and Gluing formulas remain editable. **Detach** makes a separately editable copy. **Link** follows the current Atlas again. **Copy example** replaces Gluing with a detached example on these disks. Undo recovers the previous applied state.
6. Use **Project → Save project** for the connection and both applied sources. A .tsr download contains one program. Apply or separately save drafts first. History is local to this session.

## Transfer inventory

| Tool | Mathematical input and output | Editing and selection | Persistence and connection |
| --- | --- | --- | --- |
| Geodesic Atlas | Normal disks in radians, chart A endomorphism, seam switches → transition matrices and candidate tensor in C | Disk handles and radius, local tensor columns, probe, target | Project diskRegistry. Live disk link or detached copy. Workbench receives a 3D block snapshot. |
| Tensor Gluing | Same disks and local polynomial fields → overlap evidence and conditional field output | Disk edits when unpinned, local formulas, grid and probe | Project diskRegistry. Point selection can be copied explicitly. Workbench receives a point snapshot. |
| Workbench | Schematic operations → evaluated values and selected geometry | Edit graph and source. Select a node or probe | Project schematic. Imported blocks have no reverse link to a lab. |
| Explorer World | Euclidean 3D vectors, maps and bilinear tensors → placements and shared probe readouts | Pose and camera edits affect display. Wire and input changes edit the Workbench graph. | Project explorerWorld. Top-level links follow ID and require matching kind. Duplicates freeze. Export wires replays supported binary operations over numerical leaves. |
| Notebook | Metric runs and observations → comparison curves and tables | Select runs, tick and observable | Project and notebook JSON. No shared disk input yet. |
| Proof Canvas | Premises and inference steps → dependency trace and obligations | Select and edit a proof step | Project and .proof file. Gluing results are not automatically premises or certificates. |

## Implementation and checks

The registry uses two fixed project-local program slots and versioned disk references. Linked inputs share atlas.disks and its revision. A pin retains an older revision of that reference. Detached Gluing owns gluing.disks. Read source through the TensorScript port contract and rederive its metadata before applying a project. A v1 project without diskRegistry starts with the independent examples. Invalid metadata or mismatched shared revisions fail during preparation.

A source edit updates its own program revision. Only a disk change propagates to the other program. Camera and window actions are outside the registry. This pair evaluates synchronously. There are no pending worker results or user-deletable registry nodes. Extend revision checks and deletion previews before exposing asynchronous or removable objects. The current undo buffer holds up to 80 prior states. It is separate from Workbench history.

Run npm run verify for the registry tests and synthetic DOM replay. The latter exercises the bundled editors, including pin, detach, draft protection, saved links and chart dragging. Visual layout remains a separate manual check.
