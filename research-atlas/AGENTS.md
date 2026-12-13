# Research Atlas interface guidance

- Use the shared application shell and choose layouts by available space. Use intrinsic grid sizing and allow grid and flex children to shrink.
- Use container queries for panels that can appear in narrow workspaces on wide screens. Keep content and interaction state in the original components as layouts change.
- Allow intentional tables and document previews to scroll in their own accessible regions. Keep ordinary labels at natural word boundaries. Wrap long user-supplied strings where appropriate.
- Preserve visible focus and a minimum 44 CSS pixel target for major touch actions. Test short landscape viewports and safe-area spacing for sheets.
- Put brief help beside the relevant action. Keep worked examples, detailed methodology and academic guidance accessible through existing tutorials and learning resources.
- Add narrow and wide coverage to the existing Playwright regression suite. Verify representative resize interactions and inspect rendered screenshots before release.
