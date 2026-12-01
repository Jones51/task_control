import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy · Task Control" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-sm leading-6">
      <h1 className="mb-6 text-2xl font-semibold">Privacy policy</h1>
      <p className="mb-4">
        Task Control is a portfolio demo. All tasks, people and projects shown in it are fictitious.
      </p>
      <h2 className="mb-2 mt-6 text-base font-semibold">What we collect</h2>
      <p className="mb-4">
        When you sign in with Google, the authentication provider (Supabase Auth) stores your Google account
        id, email address, name and avatar so you can stay signed in. Visitors are not added to the team and
        their details are not shown to other users.
      </p>
      <h2 className="mb-2 mt-6 text-base font-semibold">What we don&apos;t do</h2>
      <p className="mb-4">
        We don&apos;t send emails, sell data, use advertising or tracking cookies, or share your data with third
        parties beyond the hosting providers needed to run the app (Vercel and Supabase).
      </p>
      <h2 className="mb-2 mt-6 text-base font-semibold">Deleting your data</h2>
      <p className="mb-4">
        Ask the project owner through the GitHub repository to remove your account at any time.
      </p>
      <Link href="/login" className="text-primary underline underline-offset-4">
        Back to sign in
      </Link>
    </main>
  );
}
