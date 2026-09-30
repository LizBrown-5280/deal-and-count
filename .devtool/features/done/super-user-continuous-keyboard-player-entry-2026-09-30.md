---
id: "super-user-continuous-keyboard-player-entry-2026-09-30"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-09-30T20:47:27.247Z"
modified: "2026-09-30T21:39:34.537Z"
completedAt: "2026-09-30T21:39:34.537Z"
labels: []
order: "Zw"
---
# Super-User Continuous Keyboard Player Entry

**As a** Score Pad Host (e.g., Game Night Scorer)

**I want to** seamlessly add new player seats by pressing `Tab` or `Enter/Next` on my keyboard

**So that** I can rapid-fire input the entire table roster without ever having to lift my hands to click the "+ Add Player" button.

---

📋 Acceptance Criteria

**1. Continuous Insertion Flow**

- **Given** I am filling out the **current last player name input field** in the traditional sequential clockwise view (`Variant 2`);
- **When** I press the physical `Tab` key (on desktop) or the virtual `Enter / Next` key (on mobile phone browsers);
- **And** the current text input field **is NOT empty** (contains valid string characters);
- **Then** the application must automatically invoke the existing `addFlatPlayer()` method to append a fresh, blank row slot string;
- **And** focus must instantly and programmatically advance into the newly created input field so I can continue typing immediately.

**2. Smooth Entry Exit Boundary**

- **Given** I am on the **current last player input field**;
- **When** I press `Tab` or `Enter / Next` but **the current text field IS empty**;
- **Then** the application must **NOT** create a new line;
- **And** it should safely remove focus (`blur()`) from the input stream, allowing the user's natural tab behavior to land on the primary action button (`START SCORING ➔`).

**3. Form Factor Resilience**

- The solution must support both physical desktop keyboard hardware events (`keydown.tab`) and soft mobile web browser keyboard submit keys (`keydown.enter`).

Implementation progress:

- The final sequential player field now adds a new blank player when Tab or Enter is pressed with a non-empty name.
- Focus moves directly into the newly created player field.
- Empty final fields do not create another row and are blurred so the user can continue to the primary action.
- Group-entry fields and non-final player fields retain their normal keyboard behavior.

---