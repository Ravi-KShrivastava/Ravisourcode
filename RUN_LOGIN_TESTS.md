# How to Run APEX Login Tests Securely

## Option 1: Using Environment Variables (RECOMMENDED)

### Step 1: Set Environment Variables
```powershell
$env:APEX_USERNAME = "ADMIN"
$env:APEX_PASSWORD = "admax"
$env:Path += ";C:\Program Files\nodejs"
```

### Step 2: Run the Login Test
```powershell
cd D:\Cloud_Working
npx playwright test tests/login.spec.ts
```

### Step 3: View Results
```powershell
npx playwright show-report
```

---

## Option 2: Create a .env File (Local Only - Add to .gitignore)

### Step 1: Create .env file
```
APEX_USERNAME=ADMIN
APEX_PASSWORD=admax
```

### Step 2: Install dotenv
```powershell
$env:Path += ";C:\Program Files\nodejs"
npm install dotenv --save-dev
```

### Step 3: Update playwright.config.ts
Add at the top:
```typescript
import dotenv from 'dotenv';
dotenv.config();
```

### Step 4: Run tests
```powershell
npx playwright test tests/login.spec.ts
```

---

## What the Script Does

1. ✓ Navigates to your APEX login page
2. ✓ Enters username (from APEX_USERNAME env var)
3. ✓ Enters password (from APEX_PASSWORD env var)
4. ✓ Clicks the login button
5. ✓ Verifies successful login
6. ✓ Takes a screenshot
7. ✓ Ready for further navigation tests

## UI Mode (Interactive Debugging)

For step-by-step debugging:
```powershell
$env:APEX_USERNAME = "ADMIN"
$env:APEX_PASSWORD = "admax"
$env:Path += ";C:\Program Files\nodejs"
npx playwright test tests/login.spec.ts --ui
```

## Important Security Notes

- **Never** commit passwords to version control
- Always use environment variables in production
- Add `.env` to your `.gitignore` file
- Use `.env.example` to document required variables without credentials
