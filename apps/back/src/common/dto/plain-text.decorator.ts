import { buildMessage, ValidateBy } from 'class-validator';
import type { ValidationOptions } from 'class-validator';

/** A control character, or half of a surrogate pair: `jsonb` cannot store them. */
const NOT_PLAIN = /[\p{Cc}\p{Cs}]/u;

/**
 * A text of `min` to `max` characters with no control character, for a text that the database
 * stores. It counts the characters as PostgreSQL does: an emoji is one character
 * (openspec change 261223-0912, SF4).
 */
export function IsPlainText(
  min: number,
  max: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isPlainText',
      constraints: [min, max],
      validator: {
        validate: (value: unknown): boolean => {
          if (typeof value !== 'string' || NOT_PLAIN.test(value)) return false;
          const { length } = Array.from(value);
          return length >= min && length <= max;
        },
        defaultMessage: buildMessage(
          (each) =>
            `${each}$property must have $constraint1-$constraint2 characters and no control characters`,
          options,
        ),
      },
    },
    options,
  );
}
