# Branch — Binary Search Tree Visualizer

An interactive, responsive BST learning app built with plain HTML, CSS, and vanilla JavaScript. No build step or external JavaScript libraries are required.

## Run it

Open `index.html` in a modern browser. For local serving, you can run `python -m http.server` from this folder and visit `http://localhost:8000`.

## Features

- Insert, search, delete, and clear BST values (integer inputs from -999 to 999; duplicates are rejected).
- Explore inorder, preorder, postorder, and level-order traversals.
- Step through comparisons and mutations with Play/Pause, Next, Previous, Reset, and speed controls.
- Inspect an SVG-rendered tree with highlighted comparison paths, active nodes, and search results.
- See traversal output accumulate as nodes are visited.
- Load balanced, skewed, and classic sample datasets, or generate a random tree.
- Use quiz mode to check understanding of BST rules, traversal, and complexity.
- Review the BST ordering property, the three deletion cases, why inorder traversal is sorted, and average/worst-case time complexity.

## Notes

Tree operations are animated as a sequence of snapshots, so stepping backward and forward does not lose the final result. Starting another operation completes the current animation first. Search, insert, and delete take `O(h)` time where `h` is tree height; traversals take `O(n)`. Because this is an ordinary unbalanced BST, `h` may be as large as `n`.
