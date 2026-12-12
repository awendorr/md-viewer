# Third-party software

This extension bundles the following open source libraries. They are included
unmodified from npm (Mermaid is shipped as its official prebuilt
`dist/mermaid.min.js`; the others are bundled with esbuild from their npm
packages). No code is loaded from remote servers.

| Library | Version | License | Source |
| --- | --- | --- | --- |
| marked | 18.4.1 | MIT | https://github.com/markedjs/marked |
| highlight.js | 11.12.0 | BSD-3-Clause | https://github.com/highlightjs/highlight.js |
| KaTeX | 0.19.1 | MIT | https://github.com/KaTeX/KaTeX |
| DOMPurify | 3.5.1 | MPL-2.0 OR Apache-2.0 | https://github.com/cure53/DOMPurify |
| Turndown | 7.2.5 | MIT | https://github.com/mixmark-io/turndown |
| Mermaid | 12.4.1 | MIT | https://github.com/mermaid-js/mermaid |

The full license texts are in each package's repository and in `node_modules/<package>/LICENSE`
after `npm ci`.
