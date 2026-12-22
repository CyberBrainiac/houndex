# Delta for front-error-ui

## ADDED Requirements

### Requirement: Readable Error ID

`ErrorScreen` SHALL show the line `Error ID: <digest>` with a contrast of 4.5:1 or more on the page background in the light and the dark theme. The color SHALL be `zinc-500` in the light theme and `zinc-400` in the dark theme.

#### Scenario: Error ID colors

- **WHEN** the test renders `<ErrorScreen error={theTestServerError} retry={retry} />`
- **THEN** the element with the text `Error ID: 2853510237` has the classes `text-zinc-500` and `dark:text-zinc-400`
