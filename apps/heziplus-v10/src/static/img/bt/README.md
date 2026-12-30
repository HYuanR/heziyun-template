# BT page assets

- `hero.png`: hero illustration generated with built-in ImageGen from the user-supplied BT page reference. Live headline, description, buttons and statistics are implemented in Vue. Prompt: `.tmp/bt-assets/hero-prompt.md`.
- `cubes.png`: matching decorative glass cubes generated with built-in ImageGen. White background, displayed with `mix-blend-mode: multiply`. Prompt: `.tmp/bt-assets/cubes-prompt.md`.
- `icons/ubuntu.svg`: Devicon v2.15.1 circular Ubuntu logo.
- `icons/centos.svg`, `debian.svg`, `opensuse.svg`, `windows.svg`: [Devicon v2.16.0](https://github.com/devicons/devicon/tree/v2.16.0), original multicolor assets. See `icons/devicon-license.txt`.
- Other `icons/*.svg`: [Remix Icon v4.6.0](https://github.com/Remix-Design/RemixIcon/tree/v4.6.0), filled icons. Downloaded from jsDelivr and the Iconify mirror; original vector paths retained. See `icons/remix-license.txt`.

All images are served locally. No runtime dependency on an image CDN or icon API.
