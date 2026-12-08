SHOP O – patched source

1) Extract this folder.
2) Run: npm install
3) Run: npm run dev
4) Open the Vite URL and import your original PGS JSON backup from the Backup menu.

Changes:
- Order rows are clickable and show full order details.
- Order table separates payment status from trade/work status (waiting = รอเทรด; traded = เทรดเสร็จแล้ว).
- Customer names are clickable and show customer details, linked game IDs, and order history.
- Game account cards are clickable and show stock item details and images.
- Original JSON backup structure is retained; importing does not rewrite its data schema.

Keep the original backup in a safe private location. It contains private customer/account information and security settings. Do not publish it.
