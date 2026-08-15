# Playwright MCP Server Setup Guide

## Installation Status
✓ Playwright installed (v1.63.0)  
✓ MCP Server configured  
✓ Test configuration ready

## Quick Start

### 1. Run Tests
```powershell
cd D:\Cloud_Working
$env:Path += ";C:\Program Files\nodejs"
npx playwright test
```

### 2. Run Tests in UI Mode (Interactive)
```powershell
npx playwright test --ui
```

### 3. Run Specific Test File
```powershell
npx playwright test tests/example.spec.ts
```

### 4. Debug Tests
```powershell
npx playwright test --debug
```

### 5. View Test Reports
```powershell
npx playwright show-report
```

## Directory Structure
- `tests/` - Your test files
- `playwright.config.ts` - Main configuration
- `.mcp/servers.json` - MCP server configuration

## Use Cases for Your APEX Application
- **UI Testing** - Verify APEX page elements load correctly
- **Login Testing** - Test authentication flows
- **Form Testing** - Validate form submissions and validations
- **Navigation Testing** - Test APEX page navigation
- **Screenshot Testing** - Visual regression testing
- **Performance Testing** - Measure page load times

## Example Test Template
Create new test files in the `tests/` folder following this pattern:

```typescript
import { test, expect } from '@playwright/test';

test('My APEX feature', async ({ page }) => {
  // Navigate to your page
  await page.goto('/path/to/page');
  
  // Interact with elements
  await page.fill('input[name="field"]', 'value');
  
  // Assertions
  await expect(page.locator('text=Success')).toBeVisible();
});
```

## MCP Integration
The Playwright MCP server is configured in `.mcp/servers.json` and can be used with:
- Claude Code
- VS Code Copilot Chat
- Other MCP-compatible AI agents
