# D2R Trade Guide Column Split Plan

## Goal Description
Create a clearer reference guide for Diablo 2 Resurrected (D2R) by separating the condition details of each base item into distinct columns: **洞數 (Sockets)**, **無形 (Ethereal)**, and **ED (Superior / 15% Enhanced)**. This allows players to quickly filter items based on these attributes when searching for rune‑word bases.

## Proposed Changes
- **File:** `d2r_bases_trade_guide.md`
  - Update all existing tables (armors, shields, weapons, two‑handed swords, two‑handed maces, polearms) to replace the combined "條件 / 屬性" column with four separate columns:
    - `洞數` – socket count (e.g., `3S`, `4S`, `0S`).
    - `無形` – `是` if the item is Ethereal, otherwise `否`.
    - `ED` – `是` if the item has a Superior/15% Enhanced attribute, otherwise `否`. When the exact value is known (e.g., `15% ED`), list it.
    - Keep the original columns for `主要用途 (符文之語)`, `預估交易行情 (參考值)`, and `備註 / 交易熱度`.
  - Adjust the table headers and rows accordingly, preserving existing data.
  - Add a brief legend at the top of the document explaining the new columns.

## Verification Plan
1. **Manual Visual Check** – Open the updated `d2r_bases_trade_guide.md` and verify that:
   - Every table now contains the new columns.
   - All rows retain their original information, only re‑organized.
   - No markdown syntax errors (e.g., mismatched pipes) that would break rendering.
2. **Render Test** – Use a local markdown viewer (e.g., VS Code preview) to ensure the tables display correctly.
3. **Content Accuracy** – Cross‑reference a few sample rows with the original data (e.g., `法師鎧甲`, `君主盾`, `巨神之刃`) to confirm that socket count, ethereal flag, and ED status were transferred correctly.

No automated tests exist for this documentation; the verification relies on manual inspection.
