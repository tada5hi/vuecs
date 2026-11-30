import { FILTER_ANY_VALUE } from './constants';

/**
 * The in-control value of the "any" option: {@link FILTER_ANY_VALUE}, extended
 * until no supplied option value equals it.
 */
export function resolveAnyValue(values: readonly string[]): string {
    let value: string = FILTER_ANY_VALUE;

    while (values.includes(value)) {
        value += '_';
    }

    return value;
}
