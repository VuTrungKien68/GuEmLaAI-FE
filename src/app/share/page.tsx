import { Metadata } from "next";
import SharePageClient from "./SharePageClient";

type Props = {
  searchParams?: { img?: string };
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const imageUrl = searchParams?.img || "";

  const title = "AI-Generated Fashion Try-On | GuEmLaAI";
  const description =
    "Check out this amazing AI-generated virtual fashion try-on created with GuEmLaAI. Try different outfits instantly with AI technology!";
  const siteName = "GuEmLaAI";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName,
      url: imageUrl ? `https://nocatch.duckdns.org/share?img=${encodeURIComponent(imageUrl)}` : undefined,
      images: imageUrl ? [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: "AI-generated fashion try-on result",
        },
      ] : [],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  };
}

export default function SharePage({ searchParams }: Props) {
  return <SharePageClient imageUrl={searchParams?.img} />;
}
