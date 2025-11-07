# Testing Documentation

This directory contains the test setup and utilities for the web application.

## Running Tests

From the web app directory:
```bash
cd apps/web
pnpm test              # Run all tests
pnpm test:ui           # Run tests with UI
pnpm test:coverage     # Generate coverage report
```

## Test Files

- `setup.ts` - Global test configuration
- `../lib/utils.test.ts` - Utility function tests (115 tests)
- `../components/emoji-picker.test.tsx` - Component tests (45 tests)

## Writing Tests

### Pure Functions
```typescript
import { describe, expect, it } from "vitest";

describe("myFunction", () => {
  it("should handle normal input", () => {
    expect(myFunction("input")).toBe("output");
  });
});
```

### React Components
```typescript
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

describe("MyComponent", () => {
  it("should render", () => {
    render(<MyComponent />);
    expect(screen.getByText("Hello")).toBeInTheDocument();
  });
});
```

## Resources
- [Vitest Docs](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)