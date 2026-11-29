# 09: How an Interest gets its colour

Type: grilling
Status: open
Blocked by: none

## Question

How is an Interest's `color` (Data model and Firestore rules) chosen: assigned from a fixed palette in creation order, picked by the Member from a palette, or free hex; how does it stay readable as a `<Pin>` on the Google basemap (light and dark), and what happens when a Trip has more Interests than the palette has colours?

## Context

The seed script (How the seed Places get in) imports this ticket's colour rule from the app's code for the two seed Interests: Coffeeshop is created first, Smoker-friendly bar second. The rule must therefore live in a module that both the app and a Node script can import.
