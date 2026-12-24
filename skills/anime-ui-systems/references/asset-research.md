# Asset research, discovery and licensing

## 1. Search order

Use this order when sourcing visual assets:
1. Roblox Creator Store / Studio Toolbox for Roblox-ready assets and IDs.
2. Creator's own website or repository for original files and exact license.
3. Established free asset libraries with explicit per-pack licenses.
4. Public portfolios/tutorials only as visual study, not asset downloads.
5. Commission or create original assets when no usable license is verified.

Search by asset role, not only by style: `anime UI panel`, `HUD frame`, `rarity border`, `inventory slot`, `button states`, `ornamental divider`, `halftone texture`, `sparkle overlay`, `abstract shard`, `gradient mask`, `icon set`.

## 2. Research findings

| Source | Material | Cost/access | License confidence | Recommended use |
|---|---|---|---|---|
| [Roblox Creator Store](https://create.roblox.com/store) | 2D UI assets, images, plugins and other creator assets | many free listings; filter and inspect each item | per-asset terms must be checked | Roblox-native discovery and import |
| [Kenney UI Pack](https://kenney.nl/assets/ui-pack) | 430 UI elements, buttons, panels, sliders; PNG/SVG | free / name-your-price | CC0 stated by creator | neutral base controls, prototyping, recoloring |
| [Kenney UI Pack RPG Expansion](https://kenney.nl/assets/ui-pack-rpg-expansion) | 85 RPG interface elements | free | CC0 stated by creator | fantasy-adjacent frames and controls |
| [Kenney UI Pack — itch.io](https://kenney-assets.itch.io/ui-pack) | 400+ sprites and vector source files | free / name-your-price | CC0 1.0 stated on source page | editable neutral UI primitives |
| [OpenGameArt — UI Set 1](https://opengameart.org/content/ui-set-1) | buttons, skill bars, XP bars, portrait frame | free | CC0 listed | RPG HUD primitives; check archive contents |
| [OpenGameArt — UI Elements](https://opengameart.org/content/ui-elements-0) | dark UI elements and interface art | free | CC0 listed | background/ornament exploration |
| [OpenGameArt — UI Resources](https://opengameart.org/content/ui-resources) | RPG UI resources | free | CC0 listed | broad RPG reference |
| [RbxUiStudio](https://github.com/MarkRuiz00/RbxUiStudio) | skill/editor/MCP workflow and example catalog | public repository | upstream MIT; bundled third-party assets not covered | architecture and implementation workflow, not anime asset source |
| [Anime Design UI Feedback](https://devforum.roblox.com/t/anime-design-ui-feedback/3826571) | Battle Pass, buttons, summons, upgrades visual discussion | public forum | images/art not licensed for reuse by the post | visual critique and design study |
| [GFXComet](https://gfxcomet.com/) | anime UI tutorials, PSD/RBXM products and examples | mixed; many products paid | product-specific; do not assume reuse rights | learning and visual analysis only |
| [PenUI](https://penui.dev/library) | UI kits, anime HUD, panels, buttons and bars | mixed/free and paid tiers | pack-specific | design inspiration; verify access and terms |
| [OTRON_TV portfolio](https://www.otrontv.com/) | anime summon, shop, settings, quests and mastery screens | public portfolio | no reuse rights implied | visual analysis only |

### Free assets versus anime-specific assets

The research found useful free, permissively licensed **generic UI** packs, but did not establish a broad anime-specific pack with verified commercial-use rights. Kenney and CC0 OpenGameArt resources are useful as base primitives, not as a finished anime art direction. Build original anime-specific headers, masks, rarity frames and character art, or use assets whose individual license explicitly permits the intended use.

## 3. Creator Store verification checklist

For every candidate:
- record exact asset name, creator, asset ID and source URL;
- inspect the current listing and creator permissions;
- distinguish free-to-use from free-to-download;
- check whether the listing contains scripts, remote code or dependencies;
- inspect imported instances before placing them in a production hierarchy;
- remove unknown scripts and never run imported code without review;
- check image ownership, trademarks, character likeness and third-party artwork;
- record the date checked and the decision (approved, restricted, rejected, unknown).

A free Roblox asset listing is not a blanket license for all third-party artwork embedded in it. Do not infer permission to redistribute source files outside Roblox.

## 4. License vocabulary

- **CC0:** public-domain dedication/waiver; retain the source and license record as good provenance practice.
- **CC BY:** attribution is required; preserve author, title, source and license link, and note modifications.
- **MIT:** applies to code and included materials within the license scope; it does not automatically cover separately licensed art, fonts or media.
- **Unknown / custom terms:** do not use in a commercial release until clarified.

Do not bundle third-party asset binaries in this skill package. Link to the creator's source and record license status instead.

## 5. Asset ledger template

| Asset | Creator | Source | Asset ID/file | License | Commercial use | Checked | Decision |
|---|---|---|---|---|---|---|---|
| Example icon set | creator | URL | ID | CC0/CC BY/custom | yes/no/unknown | YYYY-MM-DD | approved/review |

