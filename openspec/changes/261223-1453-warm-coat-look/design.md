# Design — 261223-1453 Warm coat look

## 1. Decisions

| ID  | Decision                                                                                                                                                                             | Reason                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| WL1 | `globals.css` holds the values of `docs/design-system/tokens.css` as CSS variables. `@theme inline` gives them to Tailwind, for example `bg-surface`. A test compares the two files. | The template and the code cannot become different without a failed test.       |
| WL2 | A component uses the token classes only. The variable changes with the theme, so no class needs a `dark:` pair.                                                                      | One class for two themes. A new page gets the correct dark theme with no work. |
| WL3 | Each main action has the dark fill `action`, also `Sign in` in the header. In the dark theme the fill is beige.                                                                      | The same action must look the same in each place.                              |
| WL4 | The sizes of the call to action are `large` (56px), `regular` (44px) and `compact` (32px).                                                                                           | The home page needs a large action. 44px is a comfortable size for a finger.   |
| WL5 | Controls are pills. Cards and blocks have the radius 28px, and fields have 16px.                                                                                                     | The brand has round and bean shapes.                                           |
| WL6 | The dark theme follows the setting of the system, as today.                                                                                                                          | The app has no theme switch.                                                   |

## 2. Tokens

`docs/design-system/tokens.css` holds the values, and `docs/design-system/README.md` holds the rules. These pairs are the most important ones.

| Token            | Light     | Dark      | Use                                    |
| ---------------- | --------- | --------- | -------------------------------------- |
| `background`     | `#ffffff` | `#15110f` | The page                               |
| `surface`        | `#f8f2e4` | `#231c18` | The header, a panel, a benefit card    |
| `surface-strong` | `#efe4cc` | `#3a2e26` | The second level of a warm area        |
| `foreground`     | `#1f1a17` | `#f8f2e4` | Text                                   |
| `muted`          | `#6f5644` | `#c9b79c` | Secondary text                         |
| `action`         | `#1f1a17` | `#efe4cc` | The fill of the main action            |
| `accent`         | `#8b5e3c` | `#c99b6d` | Bean shapes and paw prints, never text |

Each pair of text and background has a contrast of 4.5:1 or more.

## 3. Not in this change

| Item                            | Where it goes                                                    |
| ------------------------------- | ---------------------------------------------------------------- |
| The new header                  | Change `261223-1352`                                             |
| The new home page               | Change `261223-1353`                                             |
| A new layout of the other pages | No plan. They keep the layout and get the new colors and shapes. |
