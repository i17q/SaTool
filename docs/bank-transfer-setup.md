# Bank transfer setup (guardian-managed)

Bank transfer requests are disabled by default. Do not enable them until the responsible parent/guardian has selected and verified an account that they own and manage, confirmed the bank/provider terms for receiving SaTool payments, and approved the displayed payment instructions.

Configure these variables on the **SaTool API service** in Render. Never put bank details in frontend source code, Git commits, screenshots, or chat messages.

- `BANK_TRANSFER_ENABLED=1` only after the guardian has approved the setup. Omit it or set it to `0` to keep checkout disabled.
- `BANK_TRANSFER_BANK_NAME`: bank name.
- `BANK_TRANSFER_BENEFICIARY`: account beneficiary name.
- `BANK_TRANSFER_IBAN`: guardian-managed account IBAN.
- `BANK_TRANSFER_CURRENCY`: three-letter currency code, e.g. `AED` or `USD`.
- `BANK_TRANSFER_USD_RATE`: required when currency is not USD; guardian-approved amount of that currency per 1 USD. No exchange rate is assumed by the application.
- `BANK_TRANSFER_SWIFT`: optional SWIFT/BIC.
- `BANK_TRANSFER_INSTRUCTIONS`: optional public transfer instructions.

Checkout remains disabled unless the enable flag and all required account/pricing values are present. The app calculates displayed amounts from the existing USD catalogue and the configured rate. The guardian must verify that the configured rate and resulting totals match the actual amount they intend to receive.

## Review process

1. A signed-in customer selects a points pack or subscription and submits the sender name and bank transaction reference.
2. The API creates a pending request. It does not credit points or activate a plan.
3. An admin opens **Admin → Bank transfer requests** and independently checks the incoming transaction in the guardian-managed bank account.
4. Only after the incoming funds are confirmed, the admin approves the request. Approval and the entitlement change run in one database transaction. Rejected requests grant nothing.
5. Each request can be reviewed only once; duplicate pending requests per user are blocked.

The app does not request card numbers, passwords, one-time codes, or bank login credentials. The first version records a transaction reference rather than collecting a bank receipt image.
