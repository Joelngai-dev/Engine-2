# project.json reference

One file drives the whole ad. Start from `assets/example_project.json` (the
"Customers Don't Care" ad, exactly as delivered) and change what differs.
Paths are relative to the config file unless absolute.

| Field | What it does |
|---|---|
| `name` | Short slug; the work folder is `work-<name>/` beside the config unless `work` is set. |
| `duration` | Seconds. 25 in the reference ad. |
| `output` | Final MP4 path. Default `<work>/final.mp4`. |
| `clips` | `{"A": path, "B": path, ...}` source videos, referenced by shots. |
| `crop` | ffmpeg crop applied to every shot before scaling. The reference clips carry an "AI生成" label at top-left (x 14–84, y 14–40 on 720x1254), removed by `crop=682:1212:19:42`, which is also exactly 9:16. Omit to centre-crop to 9:16. |
| `voice.ref_wav`, `voice.ref_text` | The clone reference and its exact transcript. A wrong transcript gives a garbled clone. |
| `voice.deep`, `voice.pitch` | Deeper delivery: pitch factor with formants kept. 0.93 is the approved setting; 0.90 is about the limit before it sounds processed. |
| `lines[]` | `t` = start second, `text` = what is spoken, `rows` = how it is shown (see SKILL.md, Captions). Row words must match the spoken words one-for-one. |
| `text_y` | Vertical centre of the caption block. Default 1440 (lower third). |
| `shots[]` | `src`, `ss` (start in source), `dur` (seconds of source used), `len` (seconds on screen; the shot is slowed or sped to fit), `zoom` `[z0, z1, cx, cy]`, `freeze` (hold last frame N s, inside `len`), `vf` (extra ffmpeg filters after scaling, before the grade), `note`. Shot lengths must add up to `duration`. |
| `grade` | Override the house grade filter. |
| `particles[]` | Gold bursts: `{t, gain, len}`. |
| `flash[]` | `[t, amount, decay]` white flashes; bigger decay = shorter flash. |
| `camera` | `zoom_through[] {t, up, down}`, `punch_in[] {t, amt}`, `freeze_orbit {start, end, zoom, rot}`, `center {cx, cy}` (ffmpeg expressions of `t`, 0–1), `impacts[]`. |
| `light_leaks[]` | `{t, amt}` warm leaks over cuts. |
| `bloom` | Highlight bloom opacity, default 0.38. |
| `music` | `{id, offset, volume}` Mixkit music id; `offset` seconds into the track. |
| `freeze_audio` | `{start, end}` music dip + muffle window. |
| `riser_source` | Mixkit sfx id reversed to make the riser (default 1486). |
| `sfx[]` | `{id, t, vol}` or `{make: "riser"/"subdrop", t, vol}`. |
| `vo_echo_from` | Echo tail on the voice from this second. |
| `loudness` | Integrated LUFS, default -13. |

## Finding a music drop

Mixkit track URLs are `https://assets.mixkit.co/music/<id>/<id>.mp3`. To find
where a track hits, print loudness per second and look for the jump:

```bash
ffmpeg -v error -i track.mp3 -af "aresample=8000,asetnsamples=8000,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level" -f null - 2>&1 | grep -o "RMS_level=[-0-9.]*" | cut -d= -f2 | awk '{printf "%d:%d ", NR-1, $1}'
```

Then `offset = drop_second - turn_second_in_ad`. In the reference, Silent
Descent (614) drops at 69.5 s and the turn is at 12 s, so offset 57.5.
Browse tracks at `https://mixkit.co/free-stock-music/tag/cinematic/` (also
`trailer`, `epic`); the page HTML lists the `assets.mixkit.co/music/...` links.

Sound effects: `https://assets.mixkit.co/active_storage/sfx/<id>/<id>-preview.mp3`.
The ids in the example config are the ones used in the approved ad.
