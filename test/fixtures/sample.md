---
title: Markdown Viewer sample
tags: [demo, test]
---

# Markdown Viewer & Editor

A **feature tour** of the extension with *emphasis*, ~~strike~~, `inline code` and a [link](https://example.com).
Reference links work too: see [the spec][gfm].

[gfm]: https://github.github.com/gfm/ "GitHub Flavored Markdown"

## Lists

- Plain item
- Nested:
  - child one
  - child two
1. First
2. Second

### Tasks

- [x] Render Markdown
- [ ] Edit in place
- [ ] Save to file

## Code

```js
// syntax highlighting
function greet(name) {
  return `Hello, ${name}!`;
}
```

```python
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

## Table

| Feature | Firefox | Chromium |
| :------ | :-----: | -------: |
| Render  | ✅ | ✅ |
| Save    | dialog | direct |

## Math

Inline math: $e^{i\pi} + 1 = 0$, and a block:

$$
\int_0^\infty e^{-x^2}\,dx = \frac{\sqrt{\pi}}{2}
$$

## Diagram

```mermaid
flowchart LR
  A[Open .md] --> B{Edit?}
  B -->|yes| C[Save]
  B -->|no| D[Read]
```

## Alerts

> [!NOTE]
> Useful information that users should know.

> [!WARNING]
> Critical content demanding user attention.

> A normal quote
> spanning two lines.

---

<details>
<summary>Raw HTML</summary>

Hidden content with <kbd>Ctrl</kbd>+<kbd>S</kbd>.

</details>

Last paragraph without trailing newline.