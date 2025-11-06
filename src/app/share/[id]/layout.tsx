import { Metadata } from "next";

type Props = {
  params: { id: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = params.id;
  
  // Decode the image URL from the base64 encoded id
  let imageUrl = "";
  try {
    imageUrl = decodeURIComponent(atob(id));
  } catch (error) {
    console.error("Failed to decode image URL:", error);
  }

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
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: "AI-generated fashion try-on result",
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function ShareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
