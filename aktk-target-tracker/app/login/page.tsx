import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { hasSession } from "@/lib/auth";

export default async function LoginPage() {
  if (await hasSession()) redirect("/");
  return (
    <main className="login-page">
      <section className="login-card">
        <div className="eyebrow">Private team dashboard</div>
        <h1>AKTK Target Tracker</h1>
        <p className="subtext" style={{ marginBottom: 22 }}>Track monthly long-form views, daily pace, projections, milestones, and every counted upload.</p>
        <LoginForm />
      </section>
    </main>
  );
}
