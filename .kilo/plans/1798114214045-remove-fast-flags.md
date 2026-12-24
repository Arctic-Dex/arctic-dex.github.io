# Remove fast-flags feature from Windows app

## Goal
Remove the "Apply fast flags" / "Revert fast flags" buttons and all supporting code from `windows-app/ArcticJoiner.cs`, leaving join/server-browser/auto-rejoin/update functionality intact.

## Scope
- File: `windows-app/ArcticJoiner.cs` only.
- No changes to settings schema (no fast-flags settings exist).

## Changes
1. In settings panel constructor, delete the `fastFlagsButton` and `revertFlagsButton` declarations and their click handlers.
2. Remove their `_settingsPanel.Controls.Add(...)` calls.
3. Delete methods: `ApplyFastFlags()`, `RevertFastFlags()`.
4. Delete helpers used only by them: `SpeedFlagKeys`, `TryParseFlagsJson`, `TryReadJsonString`, `EscapeJsonText`, `ReadFlagsFile`, `BuildFlagsJson`.

## Validation
- Build via `windows-app/build.cmd` (or `dotnet build` with the csproj) and confirm no compile errors.
- Smoke: settings panel opens; no missing-control references.

## Risks
- Ensure no other code references removed helpers (grep confirms only fast-flags usage).
- Keep JSON/string helpers only if used elsewhere (none).
