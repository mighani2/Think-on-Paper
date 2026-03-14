# Testing Patterns

**Analysis Date:** 2026-03-14

## Test Framework

**Status:**
- No test framework configured
- `package.json` contains no test dependencies (jest, vitest, mocha, etc.)
- No test files detected in codebase (zero `.test.ts`, `.spec.ts`, `.test.tsx`, `.spec.tsx` files)
- Comment in CLAUDE.md: "No test framework is configured."

**Current State:**
- Testing is not implemented in this project
- All code is untested via automated frameworks
- Manual testing only (via dev server with `npm run dev`)

## Build & Validation

**Pre-Release Validation:**
```bash
npm run lint         # Run ESLint to check code style
npm run build        # Compile TypeScript, check for errors
npm run preview      # Test production build locally
```

**Compilation Checks:**
- TypeScript strict mode enforces type safety at compile time
- ESLint validates code patterns before commit
- No runtime test suite

## Manual Testing Approach

**Current Workflow:**
1. `npm run dev` starts Vite dev server with HMR
2. Manual testing in browser during development
3. `npm run build` validates TypeScript compilation
4. `npm run lint` catches style issues
5. `npm run preview` tests production build

## Future Testing Framework Recommendations

**Framework Options:**

**Vitest** (recommended for this stack):
- Native ES modules support (project uses ES2020)
- Vite integration (project already uses Vite 5)
- Fast execution with hot reload
- Similar API to Jest (low migration cost)
- React Testing Library compatible

**Jest** (alternative):
- Industry standard for React testing
- Excellent TypeScript support via `@types/jest`
- Rich mocking capabilities
- Larger bundle size, slower than Vitest

**E2E Testing with Playwright:**
- Project already has `.claire/MCP_Playwright.md` guidance
- Browser automation for user workflow validation
- Critical for visual components (ThinkingBoard, ThoughtNode interactions)
- Would validate complex React Flow interactions

## Testing Architecture (If Implemented)

**Recommended Structure:**
```
src/
├── components/
│   ├── board/
│   │   ├── ThinkingBoard.tsx
│   │   ├── __tests__/
│   │   │   └── ThinkingBoard.test.tsx
│   │   ├── ThoughtNode.tsx
│   │   └── __tests__/
│   │       └── ThoughtNode.test.tsx
│   └── ...
├── hooks/
│   ├── useBoardTheme.ts
│   └── __tests__/
│       └── useBoardTheme.test.ts
├── lib/
│   ├── api.ts
│   └── __tests__/
│       └── api.test.ts
└── ...
```

**Naming Convention:**
- Co-located tests: `__tests__/` subdirectory alongside source
- Test file naming: `[SourceFile].test.tsx` or `[SourceFile].test.ts`
- Spec files: Not used; stick with `.test.` suffix

## High-Priority Testing Areas

**If testing framework were to be added, prioritize:**

1. **API Layer** (`src/lib/api.ts`):
   - Request/response handling with JWT token injection
   - Error handling and error message extraction
   - Serialization of session data
   - Each API function: `register()`, `login()`, `getMe()`, `listSessions()`, etc.

2. **Custom Hooks** (`src/hooks/`):
   - `useAutosave()`: Debounce logic, save triggering, cleanup
   - `useBoardTheme()`: Context access, toggle behavior
   - `useAuth()`: Context guard (should throw if outside provider)

3. **Authentication** (`src/contexts/AuthContext.tsx`):
   - Login/register flows
   - Token storage/retrieval
   - Context guard errors
   - Session persistence from localStorage

4. **Canvas Serialization** (`src/lib/canvasSerializer.ts`):
   - `serializeNodes()`: Strips runtime-only fields
   - `deserializeNodes()`: Group node ordering preserved
   - `serializeEdges()`: Selected field removed
   - Array validation on deserialization

5. **Board Components** (`src/components/board/`):
   - Node creation, editing, deletion
   - Edge connections and reconnection
   - Group parent-child relationships
   - Theme switching and persistence
   - Alignment snap guides

## Testing Patterns (If Implemented)

**Unit Test Structure:**
```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { useAuth } from './useAuth';

describe('useAuth', () => {
  it('should throw error when used outside AuthProvider', () => {
    expect(() => {
      render(() => useAuth());
    }).toThrow('useAuth must be used within AuthProvider');
  });

  it('should load user from localStorage token', async () => {
    localStorage.setItem('token', 'test-token');
    // ... test implementation
  });
});
```

**Integration Test Structure:**
```typescript
describe('AuthContext', () => {
  it('should login user and persist token', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });

    await act(async () => {
      await result.current.login('test@example.com', 'password');
    });

    expect(localStorage.getItem('token')).toBe('...');
    expect(result.current.user).toBeDefined();
  });
});
```

**Mock Patterns:**
```typescript
// Mock API calls
vi.mock('../lib/api', () => ({
  login: vi.fn().mockResolvedValue({
    user: { id: '1', email: 'test@example.com', name: 'Test' },
    token: 'mock-token'
  })
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; }
  };
})();
```

## What to Test

**Always test:**
- API request/response handling with correct headers
- Error conditions and error message formatting
- State changes after async operations
- DOM presence after rendering
- User interaction workflows (form submission, button clicks)
- Context guard conditions

**Do NOT test:**
- React Flow internal behavior (tested by @xyflow/react library)
- Tailwind CSS classes (covered by E2E visual testing)
- Third-party library functions directly
- Rendering of simple presentational components without logic

## E2E Testing (Playwright)

**Recommended Scenarios:**
```typescript
test('User can create and save a session', async ({ page }) => {
  // Navigate to workspace
  // Create thought node (double-click)
  // Edit node label
  // Connect to another node
  // Switch theme
  // Verify autosave completed
  // Reload page
  // Verify data persisted
});

test('Group nodes lock/unlock behavior', async ({ page }) => {
  // Create group node
  // Lock group
  // Drag thought node (should snap to group)
  // Unlock group
  // Verify unlock behavior
});
```

**Coverage Goals (If Implemented):**
- Minimum 70% line coverage for critical paths
- 100% coverage for API layer
- 80%+ coverage for custom hooks
- 60%+ coverage for components (UI interactions harder to test)

---

*Testing analysis: 2026-03-14*
