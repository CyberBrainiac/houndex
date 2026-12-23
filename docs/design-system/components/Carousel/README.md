# Carousel

A loop of text cards: whole cards in the middle and a cut card on each side, so the customer sees that there is more.

## When to use

- On the home page, for the benefits of Houndex. Use one carousel on a page.
- Not for data of the customer, for example vacancies: a list shows them all.

## What you supply

- `label`: the name of the list for screen readers.
- `itemName`: the word for one card in the labels of the buttons ("Next benefit").
- `items`: 7 or more, each with a `title` (a noun phrase, no period) and a `text` of one or two short sentences.

## Visible cards

| Width            | Whole | Cut | Total |
| ---------------- | ----- | --- | ----- |
| 1024px and wider | 3     | 2   | 5     |
| 768px to 1023px  | 2     | 2   | 4     |
| Below 768px      | 1     | 2   | 3     |

The carousel goes from edge to edge of the screen. The screen cuts the first and the last visible card.

## Anatomy

- Card: `surface`, `space-7` padding, uneven round corners from 32px to 48px. Title `subtitle`, text `body` in `muted`. All cards have the same height.
- Gap: `space-5`, and `space-4` below 768px.
- Controls: two round buttons, 48px, on `surface`, with `LuChevronLeft` and `LuChevronRight` of React Icons. Between them, one paw for each card: `accent` for the first whole card, `line` for the others. The paws are decoration.
- The controls are at the end of the title row. Below 768px they are under the cards.

## Motion

- The cards move by one place in 400 ms after a click on a button or a swipe. They never move by themselves.
- Under `prefers-reduced-motion: reduce`, the cards change with no motion.

## Do and don't

- Do hide the cards outside the screen with `visibility: hidden`, so a screen reader does not read them.
- Don't compare Houndex with another product in a card. Tell what Houndex does.

The styles are in `components/bundle.css`. The code is not ready: change `261223-1353`.
