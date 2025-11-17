export const EXAMPLE = {
	VALUE1: "value1",
	VALUE2: "value2",
} as const;

export type Example = ObjectProperties<typeof EXAMPLE>;

export const EXAMPLE_VALUES = [EXAMPLE.VALUE1, EXAMPLE.VALUE2] as const;

export function isValidExample(value: string): value is Example {
	return EXAMPLE_VALUES.includes(value as Example);
}

/**
 * Get the object properties
 */
export type ObjectProperties<T> = T[keyof T];
