# Action, Schema, Component, Context & Hook Patterns

## Server Actions (`_actions/*.action.ts`)

Always use `next-safe-action` builders. Every action file starts with `"use server"`:

```tsx
"use server";

import { action } from "@/lib/safe-actions/safe-actions";
import { doSomethingSchema } from "../_schemas/do-something.schema";

export const doSomethingAction = action
  .metadata({ actionName: "doSomething" })
  .schema(doSomethingSchema)
  .action(async ({ parsedInput }) => {
    const { itemId } = parsedInput;

    // Perform the mutation...

    revalidatePath("/dashboard/...");

    return { success: true };
  });
```

Rules:
- `.metadata({ actionName: "camelCaseName" })` is always required
- `ActionError` for expected errors: `throw new ActionError("internal msg", "user-facing msg")`
- **Bust cache tags with `updateTag()`** after every mutation that affects cached query results (`import { updateTag } from "next/cache"`). `updateTag` is the Next 16 single-arg RYOW variant — `revalidateTag` now requires a profile argument and is generally not what you want in actions. See the tag taxonomy in `architecture.md → Cross-Request Caching`.
- Use `revalidatePath(...)` **only** for specific detail routes that are not covered by a cache tag. Do not use `revalidatePath` on list routes that have a tag — the matching `updateTag` call handles them.
- Use transactions for multi-step writes
- **Turbopack**: Use `await import()` for Prisma inside actions if you hit module-resolution warnings (see `architecture.md` → Next.js 16 caveats)
- **Turbopack**: `createSSClient` cannot be used in server actions — pass userId from server component props instead

### Tag-bust pattern

```ts
"use server";
import { updateTag } from "next/cache";

export const updateThingAction = action
  .schema(updateThingSchema)
  .action(async ({ parsedInput }) => {
    // ...prisma write...
    updateTag(`org:${orgId}:things`);
    return { success: true };
  });
```

For multi-tag mutations, call `updateTag` once per affected tag. Per-resource tags (`thing:${id}`) get busted alongside the list tag (`org:${orgId}:things`) when a mutation touches a specific entity, so warm cache survives for every OTHER entity.

### Upsert pattern (create-or-update by optional ID)

When a mutation can be either a create or an update depending on whether an ID is provided:

```tsx
if (thingId) {
  await prisma.thing.update({ where: { id: thingId }, data: { ... } });
} else {
  await prisma.thing.create({ data: { ... } });
}
```

The schema field is `z.string().uuid().optional()` — its presence is the branch condition.

### Debounced auto-save island

For inline fields that should persist without an explicit "Save" click, wrap the input in a small `"use client"` island that owns local state, debounces 500ms, and calls a single-purpose server action.

```tsx
"use client";

const DEBOUNCE_MS = 500;

export function NotesInput({ thingId, initialNotes }: Props) {
  const [notes, setNotes] = useState(initialNotes ?? "");
  const { execute, isPending } = useAction(saveNotesAction);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipFirstEffect = useRef(true);

  useEffect(() => {
    if (skipFirstEffect.current) { skipFirstEffect.current = false; return; }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      execute({ thingId, notes });
    }, DEBOUNCE_MS);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [notes, thingId, execute]);

  return <Input value={notes} onChange={(e) => setNotes(e.target.value)} />;
}
```

Store empty strings as `null` (`notes.trim() === "" ? null : notes`) so an erased field clears the column instead of persisting an empty string.

### Save-all-at-once with diff

When a feature composes a tree client-side and persists only on explicit submit, the action accepts the full draft and handles create vs. update via a `mode` flag:

```tsx
if (mode === "new") {
  await prisma.parent.create({
    data: { ..., children: { create: children.map((c, i) => ({ position: i + 1, ... })) } },
  });
  return { id };
}

// mode === "edit": diff using persistedId fields on draft nodes.
await prisma.$transaction(async (tx) => {
  // 1. Delete rows whose persistedId is no longer in the draft.
  // 2. Two-phase position update: stage to negative values, then apply final positions.
  //    Required because rows have @@unique([parent_id, position]).
  // 3. Create new rows (no persistedId) at their final positions.
});
```

Rules:
- Each nested node carries `localId` (client-stable) and optional `persistedId` (DB id, only for rows loaded from the server).
- **Preserve child rows that remain** — don't delete-and-recreate when you can update; cascading deletes will wipe related rows.
- **Two-phase position updates** are mandatory: stage every affected row to `-position` first, then apply the final positive `position`. A single pass violates `@@unique` when any reorder occurs.

### Deep relation guard in delete / deleteMany

When deleting records that need tenant-scoping through nested relations, atomically check ownership in the `where` clause:

```tsx
await prisma.child.delete({
  where: {
    id,
    parent: { org_id: member.org_id },
  },
});
```

This is safer than checking ownership separately and then deleting — it's atomic.

## Zod Schemas (`_schemas/*.schema.ts`)

Pure validation, no logic. Export schema + inferred type:

```tsx
import { z } from "zod";

export const createItemSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["A", "B"]),
});
export type CreateItemValues = z.infer<typeof createItemSchema>;
```

For complex forms, use `z.discriminatedUnion()` when the shape branches on a field.

## Client Components (`_components/*.tsx`)

`"use client"` as the very first line. Props interface above the component:

```tsx
"use client";

interface ItemFormProps {
  initialData: Item;
}

export function ItemForm({ initialData }: ItemFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<CreateItemValues>({
    resolver: zodResolver(createItemSchema),
    defaultValues: { name: initialData.name },
  });

  const { execute, isPending } = useAction(createItemAction, {
    onSuccess: () => { router.push("/dashboard"); },
    onError: ({ error }) => { toast.error(error.serverError || "An error occurred."); },
  });

  const onSubmit = (data: CreateItemValues) => execute(data);

  return <form onSubmit={handleSubmit(onSubmit)}>...</form>;
}
```

Two patterns for calling actions from client code:
- **`useAction(action, { onSuccess, onError })`** — event-driven flows with `isPending` state
- **Direct `await someAction({ ... })`** — one-off calls in hooks; check `response?.serverError`

Pure display components (no hooks, no state) can omit `"use client"` — they work as server components.

### `inFlightRef` pattern for capturing payload in `onSuccess`

`useAction`'s `onSuccess` callback is a stale closure — it cannot reliably read the React state that was current when `execute()` was called. Use a `useRef` to capture the payload just before executing:

```tsx
const inFlightRef = useRef<{ ... } | null>(null);

const { execute } = useAction(myAction, {
  onSuccess: () => {
    if (inFlightRef.current) {
      // use captured payload
      inFlightRef.current = null;
    }
  },
  onError: () => { inFlightRef.current = null; },
});

function handleSubmit() {
  inFlightRef.current = { ...captured };
  execute({ ... });
}
```

### Optimistic delete pattern

For delete actions where the `onSuccess` callback can't easily receive which item was deleted, remove it from local state immediately and fire the action. No rollback (user can refresh):

```tsx
function handleDelete(id: string) {
  setItems((prev) => prev.filter((i) => i.id !== id));
  deleteAction({ id });
}
```

## Contexts (`_contexts/*.tsx`)

Single file per context. Always this structure:

```tsx
"use client";

type MyContextType = {
  value: string;
  setValue: (v: string) => void;
};

const MyContext = createContext<MyContextType | null>(null);

export function useMy() {
  const context = useContext(MyContext);
  if (!context) throw new Error("useMy must be used within MyProvider");

  return context;
}

export function MyProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState("");
  const contextValue = useMemo<MyContextType>(() => ({ value, setValue }), [value]);

  return <MyContext.Provider value={contextValue}>{children}</MyContext.Provider>;
}
```

Rules:
- Initialize context with `null`, hook throws if outside provider
- Always `useMemo` for the `value` object
- `useCallback` with `[]` deps for stable registration/callback functions

## Hooks (`_hooks/*.ts`)

```tsx
"use client";

export function useItemEditor({ itemId, onSave }: UseItemEditorParams) {
  const [isEditing, setIsEditing] = useState(false);
  // ...

  return { isEditing, startEdit, cancelEdit, saveEdit };
}
```

Rules:
- `"use client"` at top
- Single responsibility — one hook per concern
- Return a typed object, not an array
- `useCallback` for functions passed as props or stored in refs

## URL State

Filters and sorting live in URL search params, not client state:
- Read with `useSearchParams()`, update with `router.push()`
- Always delete the `page` param when any filter changes
- Debounce search inputs (300–400ms) with `useDebounce`
