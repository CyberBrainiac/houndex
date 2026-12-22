# front-design

## Purpose

The front app has the parts of the design template in `docs/design-system/`: the call to action with the paw print, the paw trail, the dog pictures, the font and the focus ring.

## Requirements

### Requirement: Call to action

`CtaButton` and `CtaLink` SHALL show a paw print before the label. The paw print SHALL be hidden from screen readers. A click SHALL play the press animation of the paw one time.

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

### Requirement: Success trail

`PawTrail` SHALL show 5 paw prints that are hidden from screen readers. With `play`, the prints SHALL come one after another.

#### Scenario: Trail plays after a save

- **WHEN** a page shows `PawTrail` with `play`, and then with no `play`
- **THEN** each of the 5 prints has the class `animate-paw-stamp` in the first case only
- **AND** the trail has `aria-hidden="true"`

### Requirement: Dog pictures of the error screens

The error screen and the not found page SHALL show a dog picture with an empty text alternative.

#### Scenario: Picture of the error screen

- **WHEN** the page shows the error screen
- **THEN** the screen has the picture `/illustrations/sad-dog-error.webp` with `alt=""`

#### Scenario: Picture of the not found page

- **WHEN** a person opens an unknown page
- **THEN** the page has the picture `/illustrations/sad-dog-not-found.webp` with `alt=""`

### Requirement: Text and focus

Each page SHALL show its text in Geist. A link, a button or a field with the keyboard focus SHALL have an outline of 2 px.

#### Scenario: Text is in Geist (journey)

- **WHEN** a person opens an unknown page
- **THEN** the font family of `body` starts with `Geist`

#### Scenario: Focus ring of a link (journey)

- **GIVEN** a person opened an unknown page
- **WHEN** the person moves the focus to the link `Go to the home page` with the keyboard
- **THEN** the link has a solid outline of 2 px with an offset of 2 px

### Requirement: Reduced motion

The paw prints SHALL NOT move when the person asks for reduced motion.

#### Scenario: Prints stay still (journey)

- **GIVEN** the browser has `prefers-reduced-motion: reduce`
- **WHEN** a page shows an element with the class `animate-paw-press` and an element with the class `animate-paw-stamp`
- **THEN** no element has an animation
