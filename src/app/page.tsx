import { Fragment } from "react";
import Header from "../Components/Shared/Header";
import BlogForm from "@/Components/SubmitForms/BlogForm";

export default function Home() {
  return (
    <main className="min-h-screen">
      <Header />

      <BlogForm></BlogForm>
    </main>
  );
}
