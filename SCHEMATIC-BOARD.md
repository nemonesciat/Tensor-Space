# Editing a schematic in two or three dimensions

[Open the two-contraction workshop](https://nemonesciat.github.io/Tensor-Space/board-072.html#spatialBoard). Choose **Split** to see the diagram beside the 3D render. The **3D board** and **2D board** buttons change only the diagram. The **3D view** button in the workspace toolbar still expands the geometric preview.

## Trace a tensor

Select M and choose **Trace**. Follow the three slices into T, then through M to check. Choose out to see the other route. Here M binds T to a and applies the resulting map to b. The direct contraction out computes the same vector. Choose **Show all** to restore the other paths.

Drag the background to orbit, Shift-drag to pan and use the wheel to zoom. **Fit** frames the network. **Front** and **Orbit view** reset the viewing direction. Card faces stay readable while their centres rotate in three dimensions. Drag a title to move in the camera plane. Alt-drag vertically or use **Z −** and **Z +** for depth along the board's Z axis. The grid is a visual guide.

Both boards edit one calculation. Click an output dot and then a compatible input. For nodes with many inputs choose the input in the Inspector. Types and cycles are checked in both layouts. Moving a card has no mathematical effect. The first spatial view starts from the flat layout with staggered depths. After a spatial move the two arrangements are stored separately in the schematic and project files. **Arrange** resets the current layout. Camera settings are temporary.

## Edit at Project level

Right-click a card or use **Object actions**. Click a title to select one object. Shift-click each title to mark a set. Escape clears marks and cancels a pending wire.

| Command | Shortcut | Effect |
| --- | --- | --- |
| Duplicate | Ctrl+D | Copy selected nodes together, reconnecting internal references and sharing external inputs. |
| Rename | F2 | Update the selected definition, references, positions and associated pins. |
| Delete | Delete | Remove selected nodes if no surviving calculation needs them. |
| Delete branch | Context menu | Review the full downstream list before confirming. Independent inputs survive. |
| Group | Ctrl+G | Create a reusable compound from marked nodes. |
| Undo / redo | Ctrl+Z / Ctrl+Shift+Z | Restore the prior calculation and positions from the schematic. |

The schematic language currently requires one to 48 definitions. Keep at least one object when deleting. Run or revert pending source edits before editing graph objects. Inside a compound return to Project for structural edits. Shortcuts are inactive while editing text.
