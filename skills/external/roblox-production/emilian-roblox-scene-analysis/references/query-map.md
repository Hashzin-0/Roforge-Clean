# SceneAnalysisService query map

All queries require Play mode and return hierarchical `ValueTable` data.

| Method | Primary use |
| --- | --- |
| `GetInstanceCompositionAsync()` | Instance totals by category and class |
| `GetTriangleCompositionAsync()` | View-dependent triangles and draw calls by render pass |
| `GetScriptMemoryAsync()` | Per-script Luau VM heap memory |
| `GetUnparentedInstancesAsync()` | Unparented objects retained by Luau references and their host scripts |
| `GetAnimationMemoryAsync()` | Loaded animation clip memory and owning Animators |
| `GetAudioMemoryAsync()` | Loaded audio memory and owning Sound or AudioPlayer instances |

Use `pcall` per query so one unavailable feature does not erase the other observations. Preserve the error alongside successful results. Set the camera to `Scriptable` before a rendering hotspot sweep, and restore state afterward.
