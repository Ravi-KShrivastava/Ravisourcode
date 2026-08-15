-- Account Ledger Report (APEX page 903, alias ACCOUNT-LEDGER-REPORT)
-- Interactive Report source query for src/apex/pages/p00903-account-ledger-report.apx
-- Bind :SESSION_COMPANY_CODE is APEX's session state item; substitute a literal
-- CLIENT_ID value when testing this outside of APEX (e.g. in SQL Developer/SQLcl).

SELECT ACCOUNT_ID,
       ACCOUNT_NAME,
       CREDIT_DAYS
FROM   RIM_LEDGERS
WHERE  CLIENT_ID = :SESSION_COMPANY_CODE
ORDER BY ACCOUNT_ID;
