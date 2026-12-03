import { Desktop } from "@/components/os/Desktop";
import type { Metadata } from "next";
import { jsonLdHtml, profilePageJsonLd, SITE_TITLE } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(profilePageJsonLd("/", SITE_TITLE)),
        }}
      />
      <Desktop />
    </>
  );
}
