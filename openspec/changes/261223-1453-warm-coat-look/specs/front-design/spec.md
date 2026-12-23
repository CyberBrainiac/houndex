# Delta for front-design

## ADDED Requirements

### Requirement: Tokens of the design template

The front app SHALL use the colors of `docs/design-system/tokens.css` in the light and the dark theme.

#### Scenario: Colors agree with the template

- **WHEN** the test reads the color variables of `globals.css` and `docs/design-system/tokens.css`
- **THEN** each color variable of `globals.css` has the value of the template, in the light and the dark theme

#### Scenario: Code has no gray palette

- **WHEN** the test reads the `.ts` and `.tsx` files of `apps/front/src`, but not the tests
- **THEN** no file has a class with `zinc-`

#### Scenario: Colors follow the theme of the system (journey)

- **WHEN** a person opens an unknown page in the light theme, and then in the dark theme
- **THEN** the background of `body` is `rgb(255, 255, 255)`, and then `rgb(21, 17, 15)`

### Requirement: Shapes of the controls

A main action SHALL have the shape of a pill. A card or a block SHALL have a radius of 28px, and a field SHALL have a radius of 16px.

#### Scenario: Fields and buttons are round (journey)

- **GIVEN** a person with the demo session of a customer
- **WHEN** the person opens `/search-requests/new`
- **THEN** the first text field has the radius 16px
- **AND** the radius of the main action is half of its height or more

## MODIFIED Requirements

### Requirement: Call to action

`CtaButton` and `CtaLink` SHALL show a paw print before the label. The paw print SHALL be hidden from screen readers. A click SHALL play the press animation of the paw one time. Each one SHALL have the fill `action`, and the size `large`, `regular` or `compact`.

#### Scenario: CTA shows a paw print

- **WHEN** a page shows a `CtaButton` and a `CtaLink` with the label `Try again`
- **THEN** the button and the link have the name `Try again`
- **AND** each one has an `svg` with `aria-hidden="true"`

#### Scenario: Click plays the animation

- **GIVEN** a page shows a `CtaButton` with an `onClick`
- **WHEN** the person clicks the button, and the animation ends
- **THEN** the paw has the class `animate-paw-press` after the click, and not after the end
- **AND** the app calls `onClick` 1 time

#### Scenario: CTA does not send a form by accident

- **WHEN** a page shows a `CtaButton` with no `type`
- **THEN** the button has the type `button`

#### Scenario: Each size has the same dark fill

- **WHEN** a page shows a `CtaLink` of the size `large`, `regular` and `compact`
- **THEN** each link has the class `bg-action` and the class `text-on-action`
- **AND** the 3 links have different minimum heights
