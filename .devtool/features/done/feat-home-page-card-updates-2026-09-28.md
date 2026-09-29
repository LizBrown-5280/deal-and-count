---
id: "feat-home-page-card-updates-2026-09-28"
status: "done"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-09-28T17:36:42.789Z"
modified: "2026-09-28T19:04:27.721Z"
completedAt: "2026-09-28T19:04:27.722Z"
labels: []
order: "Zz"
---
# Feat: Home page card updates

The home page cards needs a little work.  These requestion are explictely for the cards found on the home page:

LAYOUT CHANGE:

- The Card Upper Content marked by its named comment, is two columns.  With the subtitle, title, and description in one column and the icon in the second. That is a waste of space for mobile devices.  I'd like the description broken out and put below that set of columns and it takes up the whole width of its container.

TITLES

- For ACE ENGINE drop the word 'ENGINE'

TAGLINES

- I'd like to add a tagline to the game's object (req)
- Use a p tag and these classes, update the data-v-... as needed.
  - &lt;p data-v-... class="text-\[10px\] font-bold text-slate-400 uppercase tracking-widest leading-none mb-4 whitespace-nowrap"&gt; ...&lt;/span&gt;
- Canasta - Melds made simple
- Swipe - Every Point Counts
- ACE - Your table. Your rules

SUBTITLES

- I'd like to be sure that the subtitles are in to the game's object (opt)
- These should show up in the description as the first element as an &lt;h3 class="subtitles"&gt;. Use a v-if to show the line if one exist.
- Canasta should get one saying "Hand, Knee, and Foot"

DESCRIPTIONS

- are the &lt;p&gt; text below the title. There is no classname 'description' right now, but that would be nice to make it easy to find.
- Switch out Swipes description to "The perfect companion for your next game. Easily track each player’s round scores, view total tallies instantly, and see who is currently in the lead."
- Switch the Canasta's description to "Canasta can be a mathematical handful to tally on scratch paper. Flip open this digital pad to track complex melds, base values, and bonuses seamlessly, and let this sheet solve all your scorekeeper woes."
- Switch out ACE's description to "Unleash the ultimate sandbox score pad. Whether you are splitting into team block seats, alternating around a circle, or counting every hand down to zero, ACE adapts on the fly to fit whatever game night throws your way."

ACTION BUTTON

- Switch "Launch configuration" button text to "Flip Open Score Pad"