# Styling Guide

## Typography

Always use the `.typo-*` utility classes defined in `globals.css`. Never hand-roll font sizes with `text-[14px]` or `text-sm`:

| Class | Use for |
|---|---|
| `.typo-h1` | Page titles |
| `.typo-h2` | Section headings |
| `.typo-h3` | Subsection headings |
| `.typo-body` | Default body text |
| `.typo-body-sm` | Smaller body text |
| `.typo-caption` | Captions, secondary info |

These classes handle responsive sizing (mobile + desktop breakpoints). Add new tokens to `globals.css` as the design system stabilizes during the port — never hardcode sizes in components.

## Colors

Use semantic token classes only. These map to CSS custom properties in `globals.css`:

**Backgrounds:** `bg-background`, `bg-card`, `bg-popover`, `bg-primary`, `bg-muted`, `bg-accent`, `bg-destructive`

**Text:** `text-foreground`, `text-card-foreground`, `text-primary-foreground`, `text-muted-foreground`, `text-accent-foreground`

**Borders:** `border-border`, `border-input`

**Ring:** `ring-ring`

Never use raw hex values or Tailwind color scales (`text-zinc-500`, `bg-blue-600`) in components. If a new color is needed, add it as a token in `globals.css` first.

### Token values

The boilerplate ships with the shadcn `new-york` / `neutral` palette (defined as `oklch()` values in `globals.css`). As the design system stabilizes during the port, replace those defaults with the brand palette and document the actual values here in a table:

> | Token | Value | Role |
> |---|---|---|
> | `--primary` | … | Primary actions, focus ring |
> | `--background` | … | Page canvas |
> | `--card` | … | Card / surface elevation |
> | `--destructive` | … | Destructive actions |
> | … | … | … |

## Surface Model

Pick a two-tier surface system early in the port and document it here. Typical pattern:

| Surface | Token | Where |
|---|---|---|
| Canvas | `bg-background` | `<body>` only |
| Surface | `bg-card` | Top bar, nav, cards, inputs, selects, sheets, sticky footers |

Rule of thumb: every interactive or grouped surface sits at card elevation; the canvas is reserved for the page background. Don't use `bg-background` inside components — if you need a surface fill, use `bg-card`.

## Button System

Pick a small set of button roles and stick to them. Suggested baseline:

| Role | `variant=` | Use for |
|---|---|---|
| **Primary** | `"default"` | The main action on a screen ("Save", "Apply", "Add") |
| **Secondary** | `"outline"` | Secondary/additive actions ("Reset", "Filter") |
| **Destructive** | `"destructive"` | Permanently destructive actions ("Delete") |
| **Ghost** | `"ghost"` | Icon-only affordances (back arrows, overflow menus, sheet close) |
| **Link** | `"link"` | Inline text actions |

### One primary per screen

A screen should have at most one Primary button (the main CTA). The Primary should command the most visual attention. Never stack two filled-primary buttons.

## Selection / Active State

Anywhere a user selects a value (tabs, segmented controls, filter chips, picker cards):

- **Active/selected:** `bg-primary text-primary-foreground` (filled primary, contrasting text)
- **Inactive/unselected:** `bg-transparent text-muted-foreground` or `bg-card text-foreground border border-border` (depending on whether a track exists)

Never use `bg-foreground text-background` (inverted) for active states unless the design system explicitly calls for it.

## Inputs and Selects

- `<Input>` and `<SelectTrigger>` use `bg-card` with a visible border.
- They are never transparent over the page background.
- The focus ring carries the brand color via `ring-ring`.

## Tabs / Segmented Control

Canonical active state is filled primary (`bg-primary text-primary-foreground`).

**Segmented control.** Track container: `inline-flex rounded-full bg-muted p-1`. Each tab button: `rounded-full px-3 py-1 text-sm font-medium`. Active: `bg-primary text-primary-foreground`. Inactive: `text-muted-foreground`.

## Status Dot Convention

```tsx
<span
  className={cn(
    "size-2 shrink-0 rounded-full",
    hasData ? "bg-success" : "bg-warning opacity-60",
  )}
/>
```

(Define `--success` / `--warning` tokens in `globals.css` when status semantics show up in the port.)

## Chips / Badges

Use `<Badge variant="outline" />` for header / row metadata chips. If a count or value needs emphasis, use `<Badge variant="outline" className="bg-accent text-accent-foreground border-transparent">`.

## Mobile-First Responsive Design

This is a mobile-first app. All styles start at mobile and scale up:

- **Base styles = mobile.** Write `flex-col gap-4 px-6` first, then add `md:flex-row md:gap-8` for desktop.
- **Never desktop-first.** Don't write `flex-row` then override with `sm:flex-col`.
- **Touch targets:** interactive elements need minimum `h-9` (36px).
- **Typography handles itself:** `.typo-*` classes already include mobile → `md:` responsive sizing.

## Layout

Layout utility classes are fine as inline Tailwind — they are structural and have no token equivalents:
- Flexbox/Grid: `flex`, `grid`, `gap-*`, `items-*`, `justify-*`
- Spacing: `p-*`, `m-*`, `space-*`
- Sizing: `w-*`, `h-*`, `max-w-*`
- Borders: `rounded-*`, `border`

## shadcn/ui

Configured with `new-york` style, `neutral` base color, Lucide icons (`components.json`).

- `src/components/ui/` — generated shadcn components. **Never edit these files.**
- `src/components/ui-custom/` — custom wrappers when shadcn needs modification.

Rules:
- Use shadcn components for all UI primitives (Button, Input, Dialog, Select, Table, etc.)
- Do not build custom versions of components shadcn provides
- If a shadcn component needs customization, create a wrapper in `ui-custom/`
- Use `cn()` from `@/lib/utils` for conditional classes
