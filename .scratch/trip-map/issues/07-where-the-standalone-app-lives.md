# 07: Where the standalone app lives

Type: grilling
Status: open
Blocked by: none

## Question

Where does the standalone trip map app's code live, and on what stack? Options: a new top-level directory in this repo as a second Hosting target, or a separate repo. Choices include Vite + React or a Next.js static export, how it deploys (`firebase.json` `hosting` array with `target`s), and whether it shares sign-in and Firestore rules with the cron dashboard or gets its own rules file section.
