export default function Home() {
  return (
    <>
      <h1>Next.js Cache Bug Reproduction</h1>
      <p>
        Go to <a href="/register">/register</a> to start the reproduction flow.
      </p>
      <p style={{ marginTop: "1rem", maxWidth: "480px", lineHeight: "1.6" }}>
        Steps: <strong>Register Admin</strong> → <strong>Delete Admin</strong>{" "}
        → <strong>Register Admin again</strong> — the second register lands on
        the wrong page.
      </p>
    </>
  );
}
