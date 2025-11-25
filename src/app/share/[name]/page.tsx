"use server";

import { redirect } from "next/navigation";

type Props = { params: { name: string } };

// This route simply redirects to the client-side share page using a stable query URL.
// It intentionally does NOT generate any server-side metadata or presigned URLs.
export default function ShareNameRedirect({ params }: Props) {
  const { name } = params;
  const url = `/share?img=${encodeURIComponent(name)}`;
  redirect(url);
}
