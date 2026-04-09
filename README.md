# Next.js Bug: Stale Client Router Cache Not Cleared by `revalidatePath` + `redirect`

**Next.js version:** 16.2.2  
**Requires:** `cacheComponents: true` (PPR / Cache Components enabled)

---

## What this repo demonstrates

A scenario where performing **create → delete → create** on a resource causes the second create to land on the wrong page — even though the server correctly writes and reads the data every time.

The server logs confirm it reads the right value on every render. The bug lives entirely in the **client router cache**.

---

## How to run

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000/register](http://localhost:3000/register).

---

## Reproduction steps

1. Go to `/register` and click **"Register Admin"**.  
   → You are redirected to `/protected` and see the protected content. ✅

2. On `/protected`, click **"DELETE ADMIN"**.  
   → The admin is deleted. The page re-renders, `ProtectContent` calls `redirect("/register")` from inside its `<Suspense>` boundary.  
   → You land on `/register`.

3. Click **"Register Admin"** again.  
   → **Expected:** redirect to `/protected`, show protected content.  
   → **Actual:** you end up back on `/register`, which shows:
   > *"woops, it does not work on the first try, try it again"*  
   > admin: goncy

4. Navigate to `/protected` manually (or click the nav link).  
   → Now it works. ✅

The bug reproduces **every time** you do create → delete → create.

---

## Explanation

### The actions

```ts
// actions.ts
export const createAdminAction = async () => {
  await writeFile("file-storage.txt", "goncy");
  revalidatePath("/protected");
  redirect("/protected");
};

export const deleteAdminAction = async () => {
  await writeFile("file-storage.txt", "");
  revalidatePath("/protected");
  // no redirect — relies on ProtectContent redirecting from inside <Suspense>
};
```

### The protected route

```tsx
// app/protected/page.tsx
const ProtectContent = async () => {
  const isAdmin = !!(await getAdmin());
  if (!isAdmin) {
    redirect("/register"); // ← called inside <Suspense>
  }
  return <DeleteAdminButton />;
};

const Protected = async () => (
  <>
    <h1>Protected</h1>
    <Suspense fallback="loading...">
      <ProtectContent />
    </Suspense>
  </>
);
```

### Why the server is always right

Server logs confirm `getAdmin()` returns the correct value on every render:

```
log from protected route "is authorized?" true   // after create
log from protected route "is authorized?" false  // after delete
log from protected route "is authorized?" true   // after re-create ← correct on server
```

The server never returns wrong data. The problem is what the client does with it.

---

## The bug

### Step-by-step client cache state

**After the delete:**

1. `deleteAdminAction` runs → `revalidatePath("/protected")` → no `redirect`.
2. Next.js "immediately updates the UI" (user is viewing `/protected`).
3. `/protected` re-renders: `ProtectContent` → `getAdmin()` = `""` → `redirect("/register")` is called **from inside the `<Suspense>` boundary**.
4. This streaming redirect is processed by the client router.
5. The client router caches the RSC response for `/protected` — **which now contains a redirect-to-/register instruction**.
6. Client navigates to `/register`.

**After the second create:**

1. `createAdminAction` runs from `/register`.
2. `revalidatePath("/protected")` is called — but the user is **not currently viewing `/protected`**.
3. Per the Next.js docs for `revalidatePath` in Server Functions:
   > *"Updates the UI immediately (if viewing the affected path). Currently, it also causes all previously visited pages to refresh when navigated to again."*
4. Because the user is **not** on `/protected`, the "immediate update" does not apply. It falls into the *"refresh when navigated to again"* path.
5. `redirect("/protected")` fires. The client router navigates to `/protected`.
6. **The client router uses the stale cached RSC for `/protected`** — the one stored in step 5 above, which says *redirect to `/register`*.
7. Client is redirected to `/register` again.
8. `/register` re-renders fresh from the server → `getAdmin()` = `"goncy"` → shows the "woops" message.

Only on the **next** navigation to `/protected` (step 4 in the reproduction) has the `revalidatePath` taken effect, and fresh RSC is finally fetched.

---

## Root cause

When a server action calls `revalidatePath(path)` followed by `redirect(path)`, and the user is **not currently viewing `path`**, the client router does not clear its cached RSC for `path` before processing the redirect. The stale cached entry — which may contain a `redirect()` instruction from a prior render's `<Suspense>` stream — is replayed during the redirect navigation.

The `revalidatePath` invalidation only takes effect for the **subsequent** navigation, not the redirect that happens within the same server action response.

This is a **read-your-own-writes failure**: `createAdminAction` writes data and immediately redirects to the page that reads it, but the client serves the page from a stale cache instead of fetching fresh RSC.

### `revalidatePath` vs `updateTag`

The correct primitive for this pattern is `updateTag`, which is explicitly designed for read-your-own-writes:

> *"immediately expires the cached data... The next request will wait to fetch fresh data rather than serving stale content from the cache."*

`revalidatePath` does not guarantee this when the affected path is not the currently-viewed route.

---

## Key files

| File | Role |
|------|------|
| `next.config.ts` | Enables `cacheComponents: true` (required to reproduce) |
| `actions.ts` | `createAdminAction` and `deleteAdminAction` with the flawed `revalidatePath` usage |
| `app/protected/page.tsx` | `ProtectContent` calls `redirect("/register")` inside `<Suspense>` — this redirect gets cached by the client router |
| `app/register/page.tsx` | Shows the "woops" message when admin exists but the user was wrongly redirected back |
| `file-storage.txt` | Flat-file "database" — always contains the correct value; confirms the server reads correctly |
